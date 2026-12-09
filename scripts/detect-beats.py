#!/usr/bin/env python3
"""
Ackermann Thailand — Beat-Sync Assisted Audio Analyzer (scripts/detect-beats.py)

Zero heavy external dependencies: uses FFmpeg PCM pipe + NumPy STFT Spectral Flux,
autocorrelation BPM estimation, Ellis-style dynamic-programming beat tracking,
4/4 downbeat estimation, RMS energy peaks, and candidate drop detection.

IMPORTANT DISCLAIMER:
  This tool is an EDITOR ASSISTANT ONLY (never guaranteed 100% accurate).
  Nitro (Editor) MUST inspect the exported timestamps against actual footage and
  story pacing before locking cuts or speed-ramps ("Story First, Effects Second").

Usage:
  python scripts/detect-beats.py "<audio_or_video_path>" \
      --start 105.0 --duration 36.0 \
      --out beats.json --csv beats.csv
"""

from __future__ import annotations

import argparse
import csv
import json
import math
import os
import subprocess
import sys
from pathlib import Path
from typing import Any

import numpy as np


SR = 22050
N_FFT = 1024
HOP = 256
FPS = SR / HOP  # ~86.1328 frames/sec


def decode_audio_ffmpeg(path: str, start: float = 0.0, duration: float | None = None) -> np.ndarray:
    """Decode any audio/video file to mono float32 PCM at 22050 Hz via FFmpeg pipe."""
    cmd = ["ffmpeg", "-v", "error", "-nostdin"]
    if start > 0:
        cmd += ["-ss", f"{start:.3f}"]
    cmd += ["-i", path]
    if duration is not None and duration > 0:
        cmd += ["-t", f"{duration:.3f}"]
    cmd += ["-vn", "-ac", "1", "-ar", str(SR), "-f", "f32le", "pipe:1"]

    proc = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=False)
    if proc.returncode != 0:
        err = proc.stderr.decode("utf-8", errors="replace").strip()
        raise RuntimeError(f"FFmpeg decode failed ({proc.returncode}): {err}")

    samples = np.frombuffer(proc.stdout, dtype=np.float32)
    if samples.size < N_FFT * 2:
        raise RuntimeError(f"Decoded audio too short ({samples.size} samples) for beat analysis.")
    return samples


def compute_stft_features(samples: np.ndarray) -> dict[str, np.ndarray]:
    """Compute Hann-windowed STFT magnitude, sub-bass flux, full-band onset flux, and RMS."""
    n_frames = 1 + (samples.size - N_FFT) // HOP
    stride = samples.strides[0]
    frames = np.lib.stride_tricks.as_strided(
        samples, shape=(n_frames, N_FFT), strides=(HOP * stride, stride)
    )
    window = np.hanning(N_FFT).astype(np.float32)
    windowed = frames * window
    spec = np.abs(np.fft.rfft(windowed, axis=1))
    log_spec = np.log1p(10.0 * spec)

    freqs = np.fft.rfftfreq(N_FFT, d=1.0 / SR)
    low_mask = (freqs >= 20.0) & (freqs <= 160.0)
    mid_mask = (freqs > 160.0) & (freqs <= 4000.0)

    diff = np.maximum(0.0, np.diff(log_spec, axis=0, prepend=log_spec[:1]))
    low_flux = diff[:, low_mask].mean(axis=1)
    mid_flux = diff[:, mid_mask].mean(axis=1)
    full_flux = 0.55 * low_flux + 0.45 * mid_flux

    # Normalize onset envelope (subtract local moving mean for sharp transients)
    win = max(5, int(round(0.35 * FPS)))
    kernel = np.ones(win, dtype=np.float32) / win
    local_mean = np.convolve(full_flux, kernel, mode="same")
    onset_env = np.maximum(0.0, full_flux - 0.85 * local_mean)
    max_val = float(onset_env.max()) if onset_env.size else 1.0
    if max_val > 1e-9:
        onset_env = onset_env / max_val

    low_energy = np.sqrt(np.mean((spec[:, low_mask] ** 2), axis=1) + 1e-12)
    rms = np.sqrt(np.mean(frames ** 2, axis=1) + 1e-12)
    rms_db = 20.0 * np.log10(np.maximum(rms, 1e-6))

    return {
        "onset_env": onset_env.astype(np.float32),
        "low_flux": low_flux.astype(np.float32),
        "low_energy": low_energy.astype(np.float32),
        "rms": rms.astype(np.float32),
        "rms_db": rms_db.astype(np.float32),
    }


def estimate_bpm(onset_env: np.ndarray, min_bpm: float = 65.0, max_bpm: float = 185.0) -> tuple[float, float, float]:
    """Estimate primary BPM via autocorrelation with log-Gaussian tempo prior centered at 120 BPM."""
    env = onset_env - np.mean(onset_env)
    n = env.size
    n_fft = 1 << (2 * n - 1).bit_length()
    ac = np.fft.irfft(np.abs(np.fft.rfft(env, n=n_fft)) ** 2, n=n_fft)[:n]
    if ac[0] <= 1e-9:
        return 120.0, 0.0, FPS * 60.0 / 120.0
    ac = ac / ac[0]

    min_lag = max(1, int(round(FPS * 60.0 / max_bpm)))
    max_lag = min(n - 1, int(round(FPS * 60.0 / min_bpm)))
    lags = np.arange(min_lag, max_lag + 1)
    bpms = 60.0 * FPS / lags

    # Gentle prior around 120 BPM to prevent extreme half/double-time errors
    prior = np.exp(-0.5 * (np.log2(bpms / 120.0) / 0.65) ** 2)
    scored = ac[lags] * prior
    best_idx = int(np.argmax(scored))
    best_lag = float(lags[best_idx])

    # Parabolic interpolation around best lag for sub-frame BPM accuracy
    if 0 < best_idx < len(scored) - 1:
        y0, y1, y2 = scored[best_idx - 1], scored[best_idx], scored[best_idx + 1]
        denom = (y0 - 2.0 * y1 + y2)
        if abs(denom) > 1e-9:
            delta = 0.5 * (y0 - y2) / denom
            best_lag += float(np.clip(delta, -0.5, 0.5))

    bpm = 60.0 * FPS / best_lag
    confidence = float(np.clip(ac[int(round(best_lag))] * 1.4, 0.0, 1.0))
    return round(bpm, 2), round(confidence, 3), best_lag


def track_beats_dp(onset_env: np.ndarray, period_frames: float, tightness: float = 100.0) -> list[int]:
    """Ellis-style dynamic programming beat tracker."""
    n = onset_env.size
    if n < 4:
        return []
    cumscore = np.zeros(n, dtype=np.float64)
    backlink = np.full(n, -1, dtype=np.int32)

    min_step = max(1, int(round(0.5 * period_frames)))
    max_step = max(min_step + 1, int(round(2.0 * period_frames)))
    offsets = np.arange(min_step, max_step + 1, dtype=np.float64)
    penalties = -tightness * (np.log(offsets / period_frames) ** 2)

    for i in range(n):
        lo = max(0, i - max_step)
        hi = i - min_step + 1
        if hi <= lo:
            cumscore[i] = float(onset_env[i])
            continue
        prev_scores = cumscore[lo:hi]
        # offsets corresponding to lo..hi-1 in descending order
        step_slice = penalties[(i - hi + 1 - min_step):(i - lo - min_step + 1)][::-1]
        candidates = prev_scores + step_slice
        best_rel = int(np.argmax(candidates))
        best_prev = lo + best_rel
        cumscore[i] = float(onset_env[i]) + float(candidates[best_rel])
        backlink[i] = best_prev

    # Start backtracking from best beat near the end
    tail_start = max(0, n - int(round(1.5 * period_frames)))
    curr = tail_start + int(np.argmax(cumscore[tail_start:]))
    beats: list[int] = []
    while curr >= 0:
        beats.append(int(curr))
        curr = int(backlink[curr])
    beats.reverse()
    return beats


def estimate_downbeats(beat_frames: list[int], low_energy: np.ndarray, onset_env: np.ndarray) -> set[int]:
    """Estimate 4/4 downbeat phase by finding which phase (0..3) has strongest sub-bass + onset energy."""
    if len(beat_frames) < 4:
        return set(beat_frames[:1])
    phase_scores = np.zeros(4, dtype=np.float64)
    for idx, f in enumerate(beat_frames):
        lo = max(0, f - 2)
        hi = min(low_energy.size, f + 3)
        score = float(np.max(low_energy[lo:hi])) * (0.5 + float(np.max(onset_env[lo:hi])))
        phase_scores[idx % 4] += score
    best_phase = int(np.argmax(phase_scores))
    return {f for idx, f in enumerate(beat_frames) if idx % 4 == best_phase}


def detect_energy_peaks_and_drops(
    rms: np.ndarray, rms_db: np.ndarray, low_energy: np.ndarray
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """Detect major RMS energy peaks and candidate bass drops (valley -> sharp energy jump)."""
    win = max(5, int(round(0.8 * FPS)))
    kernel = np.ones(win, dtype=np.float32) / win
    smooth_rms = np.convolve(rms, kernel, mode="same")
    smooth_low = np.convolve(low_energy, kernel, mode="same")
    smooth_db = 20.0 * np.log10(np.maximum(smooth_rms, 1e-6))

    # Energy peaks spaced at least 2.5s apart
    min_dist = int(round(2.5 * FPS))
    thresh = float(np.percentile(smooth_rms, 78))
    peaks: list[dict[str, Any]] = []
    i = min_dist // 2
    while i < smooth_rms.size - min_dist // 2:
        if smooth_rms[i] >= thresh and smooth_rms[i] == np.max(smooth_rms[i - min_dist // 2 : i + min_dist // 2 + 1]):
            peaks.append({
                "t": round(float(i / FPS), 3),
                "rmsDb": round(float(smooth_db[i]), 2),
            })
            i += min_dist
        else:
            i += 1

    # Candidate drops: look for local low-energy valley followed within 0.5-2.5s by >=1.45x low-band surge
    drops: list[dict[str, Any]] = []
    pre_win = int(round(1.5 * FPS))
    post_win = int(round(1.0 * FPS))
    min_drop_gap = int(round(4.0 * FPS))
    last_drop = -min_drop_gap

    med_low = float(np.median(smooth_low)) + 1e-9
    for idx in range(pre_win, smooth_low.size - post_win):
        if idx - last_drop < min_drop_gap:
            continue
        before = float(np.mean(smooth_low[idx - pre_win : idx]))
        after = float(np.mean(smooth_low[idx : idx + post_win]))
        ratio = after / (before + 1e-9)
        if ratio >= 1.45 and after >= 1.15 * med_low:
            # Refine exact jump peak within +-0.4s
            search_lo = max(0, idx - int(round(0.3 * FPS)))
            search_hi = min(low_energy.size, idx + int(round(0.5 * FPS)))
            exact = search_lo + int(np.argmax(low_energy[search_lo:search_hi]))
            valley_idx = (idx - pre_win) + int(np.argmin(smooth_low[idx - pre_win : idx]))
            drops.append({
                "t": round(float(exact / FPS), 3),
                "valleySec": round(float(valley_idx / FPS), 3),
                "jumpRatio": round(float(ratio), 2),
                "rmsDb": round(float(smooth_db[exact]), 2),
            })
            last_drop = exact

    drops.sort(key=lambda d: d["jumpRatio"], reverse=True)
    return peaks[:12], drops[:6]


def write_csv(csv_path: str, beats: list[dict[str, Any]], drops: list[dict[str, Any]]) -> None:
    drop_times = {round(d["t"], 1) for d in drops}
    Path(csv_path).parent.mkdir(parents=True, exist_ok=True)
    with open(csv_path, "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow(["time_sec", "strength", "is_downbeat", "near_candidate_drop"])
        for b in beats:
            near_drop = any(abs(b["t"] - dt) <= 0.35 for dt in drop_times)
            writer.writerow([b["t"], b["strength"], b["isDownbeat"], near_drop])


def main() -> int:
    parser = argparse.ArgumentParser(description="Ackermann Thailand Beat-Sync Assisted Audio Analyzer")
    parser.add_argument("input", help="Path to audio or video file (.mp4, .mp3, .wav, etc.)")
    parser.add_argument("--start", type=float, default=0.0, help="Start offset in seconds (default: 0.0)")
    parser.add_argument("--duration", type=float, default=None, help="Window duration in seconds (default: full track)")
    parser.add_argument("--min-bpm", type=float, default=65.0, help="Minimum BPM search bound (default: 65)")
    parser.add_argument("--max-bpm", type=float, default=185.0, help="Maximum BPM search bound (default: 185)")
    parser.add_argument("--out", default=None, help="Optional JSON output file path")
    parser.add_argument("--csv", default=None, help="Optional CSV output file path")
    args = parser.parse_args()

    if not os.path.exists(args.input):
        print(f"Error: input file not found: {args.input}", file=sys.stderr)
        return 1

    samples = decode_audio_ffmpeg(args.input, start=args.start, duration=args.duration)
    actual_dur = round(float(samples.size / SR), 3)
    feats = compute_stft_features(samples)
    bpm, confidence, period_frames = estimate_bpm(feats["onset_env"], args.min_bpm, args.max_bpm)
    beat_frames = track_beats_dp(feats["onset_env"], period_frames)
    downbeat_set = estimate_downbeats(beat_frames, feats["low_energy"], feats["onset_env"])
    energy_peaks, candidate_drops = detect_energy_peaks_and_drops(
        feats["rms"], feats["rms_db"], feats["low_energy"]
    )

    beats = [
        {
            "t": round(float(f / FPS), 3),
            "strength": round(float(feats["onset_env"][f]), 3),
            "isDownbeat": f in downbeat_set,
        }
        for f in beat_frames
    ]
    downbeats = [b["t"] for b in beats if b["isDownbeat"]]

    result = {
        "source": str(args.input),
        "window": {"startSec": round(args.start, 3), "durationSec": actual_dur},
        "estimatedBpm": bpm,
        "confidence": confidence,
        "beatCount": len(beats),
        "disclaimer": (
            "Algorithmic estimate only (not guaranteed 100% accurate). "
            "Nitro MUST verify cut and speed-ramp alignment against actual footage and story before rendering."
        ),
        "downbeats": downbeats,
        "energyPeaks": energy_peaks,
        "candidateDrops": candidate_drops,
        "beats": beats,
    }

    if args.out:
        Path(args.out).parent.mkdir(parents=True, exist_ok=True)
        with open(args.out, "w", encoding="utf-8") as f:
            json.dump(result, f, indent=2, ensure_ascii=False)

    if args.csv:
        write_csv(args.csv, beats, candidate_drops)

    summary = {
        "ok": True,
        "source": Path(args.input).name,
        "window": result["window"],
        "estimatedBpm": bpm,
        "confidence": confidence,
        "beatCount": len(beats),
        "downbeatCount": len(downbeats),
        "candidateDrops": candidate_drops[:3],
        "outJson": args.out,
        "outCsv": args.csv,
    }
    print(json.dumps(summary, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
