// Both the chat and the API check for common private details before a style request.
export function privateDetails(text) {
  const q = text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  return /@|(?:\d[\s().+-]*){7,}|sk-[\w-]{8,}|https?:\/\/|#visit=|\b(my name is|my email|my number|call me at|my address is|my phone|my last name|here.s my number|me llamo|mi nombre|mi numero|mi correo|mi telefono|mi direccion|meu nome|meu numero|meu telefone|meu endereco|je m.appelle|mon nom|mon numero|mon adresse|mon telephone)\b/.test(
    q,
  );
}
