// Bluetooth SIG Heart Rate Service §3.1 and Physical Activity Monitor Service §§2.4, 3.6.
// Standard measurements only. The band may expose neither of these characteristics.
export function heartRate(value: DataView) {
  if (value.byteLength < 2) return;
  const flags = value.getUint8(0);
  if ((flags & 6) === 4) return; // Sensor supports contact detection but has lost contact.
  if (flags & 1 && value.byteLength < 3) return;
  const bpm = flags & 1 ? value.getUint16(1, true) : value.getUint8(1);
  return bpm || undefined;
}

export type StepSummary = {
  session: number;
  subSession: number;
  walking?: number;
  intensity?: number;
  floor?: number;
};

// Keep partial records scoped to one subscription. A new connection starts from scratch.
export function stepDecoder() {
  let buffer: number[] | undefined;
  let expected = 0;
  return (segment: DataView): StepSummary | undefined => {
    if (!segment.byteLength) { buffer = undefined; return; }
    const header = segment.getUint8(0);
    const counter = header >> 2;
    if (header & 1) buffer = [];
    else if (expected !== counter) buffer = undefined;
    if (!buffer || segment.byteLength < 2 || buffer.length + segment.byteLength > 29) {
      buffer = undefined;
      return;
    }
    expected = (counter + 1) % 64;
    for (let i = 1; i < segment.byteLength; i++) buffer.push(segment.getUint8(i));
    if (!(header & 2)) return;
    const data = new DataView(Uint8Array.from(buffer).buffer);
    buffer = undefined;
    if (data.byteLength < 13) return;
    const flags = data.getUint8(0);
    const fields = [1, 2, 4, 8, 16].filter(bit => flags & bit);
    if (flags & 0xe0 || !(flags & 7) || data.byteLength !== 13 + 3 * fields.length) return;
    const read24 = (bit: number) => {
      if (!(flags & bit)) return;
      const offset = 13 + 3 * fields.indexOf(bit);
      return data.getUint16(offset, true) + 65536 * data.getUint8(offset + 2);
    };
    return {
      session: data.getUint16(1, true), subSession: data.getUint16(3, true),
      walking: read24(1), intensity: read24(2), floor: read24(4),
    };
  };
}
