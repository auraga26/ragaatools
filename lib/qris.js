// Mengubah QRIS statis jadi QRIS dinamis dengan nominal tertentu.
// Format QRIS = TLV (ID 2 digit + panjang 2 digit + nilai), diakhiri CRC16 di tag 63.

function crc16(str) {
  let crc = 0xffff;
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

function parseTlv(s) {
  const out = [];
  let i = 0;
  while (i < s.length) {
    const id = s.slice(i, i + 2);
    const len = parseInt(s.slice(i + 2, i + 4), 10);
    if (!/^\d\d$/.test(id) || !Number.isFinite(len)) throw new Error("QRIS_STATIC tidak valid");
    out.push([id, s.slice(i + 4, i + 4 + len)]);
    i += 4 + len;
  }
  return out;
}

const tlv = (id, v) => id + String(v.length).padStart(2, "0") + v;

export function makeDynamicQris(staticQris, amount) {
  const tags = parseTlv(staticQris.trim())
    .filter(([id]) => id !== "54" && id !== "63") // buang nominal lama & CRC lama
    .map(([id, v]) => (id === "01" ? [id, "12"] : [id, v])); // 11 = statis, 12 = dinamis
  tags.push(["54", String(Math.round(amount))]);
  tags.sort((a, b) => Number(a[0]) - Number(b[0]));
  const body = tags.map(([id, v]) => tlv(id, v)).join("") + "6304";
  return body + crc16(body);
}
