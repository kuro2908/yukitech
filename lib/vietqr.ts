import "server-only";
import QRCode from "qrcode";

/** Thông tin tài khoản nhận chuyển khoản – cấu hình qua biến môi trường. */
export const BANK = {
  bin: process.env.BANK_BIN || "970422", // MB Bank
  name: process.env.BANK_NAME || "MB Bank",
  account: process.env.BANK_ACCOUNT || "0901000999",
  holder: process.env.BANK_HOLDER || "CONG TY TNHH YUKITECH",
};

const tlv = (id: string, value: string) => id + String(value.length).padStart(2, "0") + value;

function crc16(s: string) {
  let crc = 0xffff;
  for (let i = 0; i < s.length; i++) {
    crc ^= s.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

/** Chuỗi VietQR (chuẩn EMVCo / NAPAS) để app ngân hàng quét và điền sẵn số tiền, nội dung. */
export function vietQrPayload(amount: number, message: string) {
  const merchant = tlv("00", "A000000727") + tlv("01", tlv("00", BANK.bin) + tlv("01", BANK.account)) + tlv("02", "QRIBFTTA");
  const body =
    tlv("00", "01") +
    tlv("01", "12") +
    tlv("38", merchant) +
    tlv("53", "704") +
    tlv("54", String(Math.round(amount))) +
    tlv("58", "VN") +
    tlv("62", tlv("08", message.slice(0, 25))) +
    "6304";
  return body + crc16(body);
}

export async function vietQrDataUrl(amount: number, message: string) {
  return QRCode.toDataURL(vietQrPayload(amount, message), { margin: 1, width: 320, color: { dark: "#0b1c30" } });
}
