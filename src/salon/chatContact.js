// Keep personal details separate from chat history, AI prompts and design links.
const key = "profiles-chat-contact-v1";
const lifetime = 30 * 60 * 1000;
let memory;

export function usPhone(raw) {
  if (typeof raw !== "string" || !/^[+\d ().-]{10,26}$/.test(raw)) return "";
  const digits = raw.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
  return /^\d{10}$/.test(digits) ? digits : "";
}
export function validName(raw) {
  return (
    typeof raw === "string" &&
    raw.length <= 80 &&
    /\p{L}/u.test(raw) &&
    !/[\u0000-\u001f\u007f<>@]/.test(raw) &&
    !/https?:\/\//i.test(raw)
  );
}
export function rememberContact(contact) {
  memory = contact
    ? { name: contact.name, phone: contact.phone, until: Date.now() + lifetime }
    : undefined;
  try {
    if (memory) sessionStorage.setItem(key, JSON.stringify(memory));
    else sessionStorage.removeItem(key);
  } catch {
    /* The current page can still prefill booking without browser storage. */
  }
}
export function bookingContact() {
  let data = memory;
  try {
    data = JSON.parse(sessionStorage.getItem(key)) || data;
  } catch {}
  if (
    data &&
    data.until > Date.now() &&
    validName(data.name) &&
    usPhone(data.phone)
  )
    return { name: data.name, phone: data.phone };
  if (data) rememberContact(null);
  return null;
}
