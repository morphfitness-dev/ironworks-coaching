"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { computeHrv, parseHeartRateMeasurement } from "@/lib/hrv";
import type { HrvReading } from "@/lib/types";

const DURATION_OPTIONS = [
  { seconds: 60, label: "1 min (quick check)" },
  { seconds: 120, label: "2 min (recommended)" },
  { seconds: 300, label: "5 min (standard short-term HRV)" },
];

type Status = "idle" | "connecting" | "recording" | "saving" | "error";

export default function HrvMonitor({
  clientId,
  coachId,
  capturedBy,
  initialReadings,
}: {
  clientId: string;
  coachId: string;
  capturedBy: "coach" | "client";
  initialReadings: HrvReading[];
}) {
  const [supported, setSupported] = useState<boolean | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [durationSeconds, setDurationSeconds] = useState(120);
  const [elapsed, setElapsed] = useState(0);
  const [liveBpm, setLiveBpm] = useState<number | null>(null);
  const [sampleCount, setSampleCount] = useState(0);
  const [deviceName, setDeviceName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [readings, setReadings] = useState<HrvReading[]>(initialReadings);

  const rrBufferRef = useRef<number[]>([]);
  const deviceRef = useRef<BluetoothDevice | null>(null);
  const startedAtRef = useRef<number>(0);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isRecordingRef = useRef(false);

  useEffect(() => {
    setSupported(typeof navigator !== "undefined" && "bluetooth" in navigator);
    return () => {
      isRecordingRef.current = false;
      if (tickRef.current) clearInterval(tickRef.current);
      deviceRef.current?.gatt?.disconnect();
    };
  }, []);

  function handleCharacteristicValueChanged(event: Event) {
    const target = event.target as BluetoothRemoteGATTCharacteristic;
    const value = target.value;
    if (!value) return;
    const { heartRate, rrIntervalsMs } = parseHeartRateMeasurement(value);
    setLiveBpm(heartRate);
    if (rrIntervalsMs.length) {
      rrBufferRef.current.push(...rrIntervalsMs);
      setSampleCount(rrBufferRef.current.length);
    }
  }

  async function handleConnect() {
    setError(null);
    setStatus("connecting");
    try {
      const device = await navigator.bluetooth.requestDevice({
        filters: [{ services: ["heart_rate"] }],
      });
      deviceRef.current = device;
      setDeviceName(device.name ?? "Heart rate monitor");

      const server = await device.gatt?.connect();
      if (!server) throw new Error("Could not connect to the device's Bluetooth service.");

      const service = await server.getPrimaryService("heart_rate");
      const characteristic = await service.getCharacteristic("heart_rate_measurement");

      rrBufferRef.current = [];
      setSampleCount(0);
      setElapsed(0);

      await characteristic.startNotifications();
      characteristic.addEventListener("characteristicvaluechanged", handleCharacteristicValueChanged);

      device.addEventListener("gattserverdisconnected", () => {
        if (tickRef.current) clearInterval(tickRef.current);
        if (isRecordingRef.current) {
          isRecordingRef.current = false;
          setStatus("error");
          setError("The device disconnected before the recording finished.");
        }
      });

      startedAtRef.current = Date.now();
      isRecordingRef.current = true;
      setStatus("recording");
      tickRef.current = setInterval(() => {
        const secs = Math.floor((Date.now() - startedAtRef.current) / 1000);
        setElapsed(secs);
        if (secs >= durationSeconds) {
          handleStopAndSave();
        }
      }, 500);
    } catch (e) {
      setStatus("error");
      setError(e instanceof Error ? e.message : "Could not connect to a heart rate monitor.");
    }
  }

  async function handleStopAndSave() {
    isRecordingRef.current = false;
    if (tickRef.current) {
      clearInterval(tickRef.current);
      tickRef.current = null;
    }
    const actualDuration = Math.max(1, Math.floor((Date.now() - startedAtRef.current) / 1000));
    deviceRef.current?.gatt?.disconnect();

    const result = computeHrv(rrBufferRef.current);
    if (!result) {
      setStatus("error");
      setError(
        "Not enough clean beat-to-beat data to compute HRV — make sure the strap has good skin contact and record for at least a minute."
      );
      return;
    }

    setStatus("saving");
    try {
      const supabase = createClient();
      const { data, error: dbError } = await supabase
        .from("hrv_readings")
        .insert({
          client_id: clientId,
          coach_id: coachId,
          captured_by: capturedBy,
          rmssd_ms: result.rmssdMs,
          mean_rr_ms: result.meanRrMs,
          mean_hr_bpm: result.meanHrBpm,
          duration_seconds: actualDuration,
          sample_count: result.sampleCount,
          device_name: deviceName,
        })
        .select("*")
        .single();
      if (dbError) throw new Error(dbError.message);

      setReadings((prev) => [data as HrvReading, ...prev]);
      setStatus("idle");
      setLiveBpm(null);
    } catch (e) {
      setStatus("error");
      setError(e instanceof Error ? e.message : "Could not save this reading.");
    }
  }

  function handleCancel() {
    isRecordingRef.current = false;
    if (tickRef.current) clearInterval(tickRef.current);
    deviceRef.current?.gatt?.disconnect();
    setStatus("idle");
    setLiveBpm(null);
  }

  if (supported === null) return null;

  if (!supported) {
    return (
      <div className="rounded-lg border border-off-white/10 bg-black/20 p-5">
        <h2 className="font-heading text-lg">Heart Rate Variability</h2>
        <p className="mt-2 font-body text-sm text-off-white/60">
          This browser doesn&rsquo;t support Web Bluetooth, so it can&rsquo;t connect to a heart
          rate monitor here. Use Chrome or Edge on desktop or Android — this doesn&rsquo;t work
          in Safari or on iOS at all.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-off-white/10 bg-black/20 p-5">
      <h2 className="font-heading text-lg">Heart Rate Variability</h2>
      <p className="mt-1 font-body text-xs text-off-white/50">
        Needs a chest strap that broadcasts real beat-to-beat RR intervals (Polar H10/H9, Wahoo
        TICKR) — not a wrist-based optical monitor, which can&rsquo;t give an accurate reading.
      </p>

      {status === "idle" && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <select
            value={durationSeconds}
            onChange={(e) => setDurationSeconds(Number(e.target.value))}
            className="rounded border border-off-white/20 bg-graphite px-3 py-2 font-body text-sm text-off-white"
          >
            {DURATION_OPTIONS.map((d) => (
              <option key={d.seconds} value={d.seconds}>
                {d.label}
              </option>
            ))}
          </select>
          <button
            onClick={handleConnect}
            className="rounded bg-iron-orange px-4 py-2 font-heading text-sm uppercase tracking-wide text-off-white transition hover:opacity-90"
          >
            Connect heart rate monitor
          </button>
        </div>
      )}

      {status === "connecting" && (
        <p className="mt-4 font-body text-sm text-off-white/60">
          Choose your device from the browser&rsquo;s pairing prompt…
        </p>
      )}

      {status === "recording" && (
        <div className="mt-4 flex flex-col gap-2">
          <div className="flex items-center gap-4">
            <span className="font-mono text-2xl text-iron-orange">{liveBpm ?? "—"}</span>
            <span className="font-body text-sm text-off-white/60">bpm · {deviceName}</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-off-white/10">
            <div
              className="h-full bg-iron-orange transition-all"
              style={{ width: `${Math.min(100, (elapsed / durationSeconds) * 100)}%` }}
            />
          </div>
          <p className="font-mono text-xs text-off-white/50">
            {elapsed}s / {durationSeconds}s · {sampleCount} beats captured
          </p>
          <div className="mt-2 flex gap-2">
            <button
              onClick={handleCancel}
              className="rounded border border-off-white/20 px-3 py-1.5 font-body text-sm text-off-white/80"
            >
              Cancel
            </button>
            <button
              onClick={handleStopAndSave}
              className="rounded bg-iron-orange px-3 py-1.5 font-heading text-sm uppercase tracking-wide text-off-white"
            >
              Stop &amp; save now
            </button>
          </div>
        </div>
      )}

      {status === "saving" && (
        <p className="mt-4 font-body text-sm text-off-white/60">Saving reading…</p>
      )}

      {error && <p className="mt-3 font-body text-sm text-iron-orange">{error}</p>}

      <ReadingsHistory readings={readings} />
    </div>
  );
}

function ReadingsHistory({ readings }: { readings: HrvReading[] }) {
  if (!readings.length) {
    return (
      <p className="mt-6 font-body text-sm text-off-white/40">
        No readings yet — connect a strap above to take the first one.
      </p>
    );
  }

  const chronological = [...readings].reverse().slice(-20);

  return (
    <div className="mt-6">
      <h3 className="font-body text-xs uppercase tracking-wide text-off-white/40">
        RMSSD Trend
      </h3>
      <Sparkline values={chronological.map((r) => r.rmssd_ms)} />

      <table className="mt-4 w-full border-collapse font-body text-sm">
        <thead>
          <tr className="text-left text-xs uppercase tracking-wide text-off-white/40">
            <th className="border-b border-off-white/10 px-2 py-1.5">Date</th>
            <th className="border-b border-off-white/10 px-2 py-1.5">RMSSD</th>
            <th className="border-b border-off-white/10 px-2 py-1.5">Mean HR</th>
            <th className="border-b border-off-white/10 px-2 py-1.5">Duration</th>
            <th className="border-b border-off-white/10 px-2 py-1.5">By</th>
          </tr>
        </thead>
        <tbody>
          {readings.slice(0, 20).map((r) => (
            <tr key={r.id}>
              <td className="border-b border-off-white/5 px-2 py-1.5 font-mono text-off-white/60">
                {new Date(r.recorded_at).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </td>
              <td className="border-b border-off-white/5 px-2 py-1.5 font-mono text-off-white">
                {r.rmssd_ms.toFixed(1)} ms
              </td>
              <td className="border-b border-off-white/5 px-2 py-1.5 font-mono text-off-white/70">
                {r.mean_hr_bpm.toFixed(0)} bpm
              </td>
              <td className="border-b border-off-white/5 px-2 py-1.5 font-mono text-off-white/70">
                {r.duration_seconds}s
              </td>
              <td className="border-b border-off-white/5 px-2 py-1.5 text-off-white/50">
                {r.captured_by}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return null;
  const width = 400;
  const height = 48;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const points = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * width;
      const y = height - ((v - min) / range) * height;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="mt-2 h-12 w-full"
      preserveAspectRatio="none"
    >
      <polyline points={points} fill="none" stroke="#E4572E" strokeWidth={2} />
    </svg>
  );
}
