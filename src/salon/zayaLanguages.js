import { hoursText } from "./zayaHours.js";
import { services, contact, profiles, owner } from "./data.js";
import { durationFor } from "./schedule.js";
export const languages = {
  en: "English",
  es: "Español",
  pt: "Português",
  fr: "Français",
};
export const locales = { en: "en-US", es: "es-US", pt: "pt-BR", fr: "fr-FR" };
const words = {
  "Who am I planning for?": [
    "¿Para quién es la cita?",
    "Para quem é a visita?",
    "Pour qui est le rendez-vous ?",
  ],
  "Contact details": ["Datos de contacto", "Dados de contato", "Coordonnées"],
  "Your name": ["Tu nombre", "Seu nome", "Ton nom"],
  "US phone number": [
    "Teléfono de EE. UU.",
    "Telefone dos EUA",
    "Téléphone américain",
  ],
  "Share with Profiles Downtown for help with this visit and to prefill booking. No marketing texts.":
    [
      "Comparte tus datos con Profiles Downtown para planear la visita y completar la reserva. Sin mensajes promocionales.",
      "Compartilhe seus dados com a Profiles Downtown para planejar a visita e preencher a reserva. Sem mensagens promocionais.",
      "Partage tes coordonnées avec Profiles Downtown pour préparer ta visite et préremplir ta réservation. Aucun SMS publicitaire.",
    ],
  "Share with salon": [
    "Compartir con el salón",
    "Compartilhar com o salão",
    "Partager avec le salon",
  ],
  "Saving…": ["Guardando…", "Salvando…", "Enregistrement…"],
  "Enter your name and a 10-digit US number.": [
    "Escribe tu nombre y un teléfono de EE. UU. de 10 dígitos.",
    "Insira seu nome e um telefone dos EUA com 10 dígitos.",
    "Indique ton nom et un numéro américain à 10 chiffres.",
  ],
  "Couldn’t save your details. Try again or skip for now.": [
    "No pude guardar tus datos. Intenta de nuevo o salta este paso.",
    "Não consegui salvar. Tente de novo ou pule esta etapa.",
    "Impossible d’enregistrer tes coordonnées. Réessaie ou passe cette étape.",
  ],
  Thanks: ["Gracias", "Obrigada", "Merci"],
  "Your details are ready for booking.": [
    "Tus datos están listos para reservar.",
    "Seus dados estão prontos para a reserva.",
    "Tes coordonnées sont prêtes pour la réservation.",
  ],
  Skip: ["Omitir", "Pular", "Passer"],
  Prices: ["Precios", "Preços", "Tarifs"],
  "Randi-Jo · by request": [
    "Randi-Jo · a petición",
    "Randi-Jo · sob consulta",
    "Randi-Jo · sur demande",
  ],
  "Request Randi-Jo": [
    "Solicitar a Randi-Jo",
    "Pedir Randi-Jo",
    "Demander Randi-Jo",
  ],
  "Choose a preferred time": [
    "Elegir horario preferido",
    "Escolher horário preferido",
    "Choisir un horaire souhaité",
  ],
  "Preferred times only. The salon confirms your time with Randi-Jo.": [
    "Elige tu horario preferido. El salón confirmará la hora con Randi-Jo.",
    "Escolha seu horário preferido. O salão confirmará o horário com Randi-Jo.",
    "Choisis ton horaire préféré. Le salon confirmera l’heure avec Randi-Jo.",
  ],
  "Choose a date and time": [
    "Elige fecha y hora",
    "Escolha o dia e o horário",
    "Choisis une date et une heure",
  ],
  "All dates": ["Todas las fechas", "Todas as datas", "Toutes les dates"],
  "Earlier dates": [
    "Fechas anteriores",
    "Datas anteriores",
    "Dates précédentes",
  ],
  "Later dates": ["Fechas siguientes", "Próximas datas", "Dates suivantes"],
  "All times": ["Todas las horas", "Todos os horários", "Tous les horaires"],
  time: ["horario", "horário", "créneau"],
  times: ["horarios", "horários", "créneaux"],
  "Find times for my look": [
    "Ver horarios para mi estilo",
    "Ver horários para meu visual",
    "Voir les créneaux pour ce look",
  ],
  "Selected look": ["Estilo elegido", "Visual escolhido", "Look choisi"],
  "My current look": [
    "Mi estilo actual",
    "Meu visual atual",
    "Mon look actuel",
  ],
  Preview: ["Vista previa", "Prévia", "Aperçu"],
  "Choose an artist": [
    "Elegir profesional",
    "Escolher profissional",
    "Choisir une pro",
  ],
  "Change artist": [
    "Cambiar profesional",
    "Trocar profissional",
    "Changer de pro",
  ],
  "Other looks": ["Otros estilos", "Outros visuais", "Autres looks"],
  "Change service": [
    "Cambiar servicio",
    "Trocar serviço",
    "Changer de prestation",
  ],
  "Full calendar": ["Calendario", "Calendário", "Calendrier"],
  "Switch service": [
    "Cambiar al sugerido",
    "Trocar pela sugestão",
    "Choisir cette option",
  ],
  "No thanks": ["No, gracias", "Agora não", "Non merci"],
  "Plan it next": ["Planear después", "Planejar depois", "Prévoir ensuite"],
  "Separate appointment": [
    "Cita aparte",
    "Agendamento separado",
    "Rendez-vous séparé",
  ],
  "Choose a time to review your request.": [
    "Elige una hora para revisar tu solicitud.",
    "Escolha um horário para revisar o pedido.",
    "Choisis un horaire pour vérifier ta demande.",
  ],
  "Plan after this visit": [
    "Para después de esta cita",
    "Depois desta visita",
    "Après cette visite",
  ],
  "We’ll stick with your first choice.": [
    "Seguimos con tu primera opción.",
    "Ficamos com a sua primeira escolha.",
    "On garde ton premier choix.",
  ],
  Remove: ["Quitar", "Remover", "Retirer"],
  "Zaya’s suggestion": [
    "Sugerencia de Zaya",
    "Dica da Zaya",
    "Conseil de Zaya",
  ],
  "Ask for price": [
    "Precio a consultar",
    "Consulte o valor",
    "Tarif sur demande",
  ],
  From: ["Desde", "A partir de", "À partir de"],
  "A fine pink French tip gives a little detail up close and still looks clean as it grows out.":
    [
      "Una francesa rosa finita tiene un detalle sutil y disimula el crecimiento.",
      "Uma francesinha rosa bem fina dá um toque delicado e disfarça o crescimento.",
      "Une fine french rose ajoute un joli détail et la repousse reste discrète.",
    ],
  "If your ends need a refresh, a trim can help your style hold its shape between visits.":
    [
      "Si quieres sanear las puntas, un corte ligero ayuda a mantener la forma.",
      "Se as pontas pedirem um cuidado, aparar ajuda a manter o formato até a próxima visita.",
      "Si tes pointes en ont besoin, une petite coupe aide à garder la forme entre deux visites.",
    ],
  "I’d pair your set with a sheer pedicure so the nail art gets the spotlight.":
    [
      "Elegiría una pedicura translúcida para que destaque el diseño de tus manos.",
      "Eu combinaria com uma pedicure translúcida para destacar a arte nas mãos.",
      "Je choisirais une pédicure translucide pour mettre le nail art en valeur.",
    ],
  "A matching pedicure ties the look together for sandal season.": [
    "Una pedicura a juego queda preciosa con sandalias.",
    "Uma pedicure combinando fica linda com sandálias.",
    "Une pédicure assortie va à merveille avec des sandales.",
  ],
  "Love that polish? A matching manicure brings the color to your hands, too.":
    [
      "¿Te encanta ese esmalte? Con una manicura a juego lo llevas también en las manos.",
      "Amou o esmalte? Que tal usar a mesma cor nas mãos também?",
      "Tu adores ce vernis ? Une manucure assortie reprend la même teinte sur tes mains.",
    ],
  "A softly shaped brow frames a fresh lash set without extra makeup.": [
    "Unas cejas suavemente definidas realzan las pestañas sin más maquillaje.",
    "Sobrancelhas bem desenhadas realçam os cílios sem precisar de mais maquiagem.",
    "Des sourcils légèrement redessinés soulignent les cils sans ajouter de maquillage.",
  ],
  "Face-framing highlights can make the movement in your cut stand out.": [
    "Unas mechas que enmarquen la cara pueden resaltar el movimiento del corte.",
    "Mechas no contorno do rosto podem realçar o movimento do corte.",
    "Des mèches autour du visage peuvent souligner le mouvement de la coupe.",
  ],

  "Platinum blonde": ["Rubio platino", "Loiro platinado", "Blond platine"],
  "Chocolate brunette": [
    "Castaño chocolate",
    "Castanho chocolate",
    "Brun chocolat",
  ],
  "Espresso black": ["Negro espresso", "Preto espresso", "Noir espresso"],
  "Cherry red": ["Rojo cereza", "Vermelho cereja", "Rouge cerise"],
  Silver: ["Plateado", "Prateado", "Argenté"],
  "Fantasy violet": [
    "Violeta fantasía",
    "Violeta fantasia",
    "Violet fantaisie",
  ],
  "Textured bob": ["Bob texturizado", "Bob texturizado", "Carré texturé"],
  "Curtain bangs": ["Flequillo cortina", "Franja cortina", "Frange rideau"],
  "Butterfly layers": [
    "Capas mariposa",
    "Camadas borboleta",
    "Dégradé papillon",
  ],
  "Hollywood curls": [
    "Rizos Hollywood",
    "Cachos Hollywood",
    "Boucles Hollywood",
  ],
  "Silky straight": ["Liso sedoso", "Liso sedoso", "Lisse soyeux"],
  Braids: ["Trenzas", "Tranças", "Tresses"],
  "Dictate with your browser’s speech service": [
    "Dictar con el servicio de voz del navegador",
    "Ditar pelo serviço de voz do navegador",
    "Dicter avec le service vocal du navigateur",
  ],
  "Pink French": ["Francesa rosa", "Francesinha rosa", "French rose"],
  "Cherry chrome": ["Cereza cromado", "Cereja cromado", "Chrome cerise"],
  "Fuchsia wave": ["Onda fucsia", "Onda fúcsia", "Vague fuchsia"],
  "Cherry blossom": [
    "Flor de cerezo",
    "Flor de cerejeira",
    "Fleur de cerisier",
  ],
  Copper: ["Cobrizo", "Acobreado", "Cuivré"],
  "Honey blonde": ["Rubio miel", "Loiro mel", "Blond miel"],
  "Rose gold": ["Oro rosa", "Dourado rosé", "Or rose"],
  "Pixie cut": ["Corte pixie", "Corte pixie", "Coupe pixie"],
  "French bob": ["Bob francés", "Bob francês", "Carré français"],
  "Layered curls": ["Rizos en capas", "Cachos em camadas", "Boucles dégradées"],
  "Beach waves": [
    "Ondas playeras",
    "Ondas de praia",
    "Ondulations effet plage",
  ],
  "Ask Zaya": ["Pregúntale a Zaya", "Fale com a Zaya", "Parler à Zaya"],
  "Weekly hours": [
    "Horario semanal",
    "Horário semanal",
    "Horaires de la semaine",
  ],
  Multilingual: ["Multilingüe", "Multilíngue", "Multilingue"],
  "AI beauty concierge": [
    "Asistente de belleza con IA",
    "Assistente de beleza com IA",
    "Conseillère beauté IA",
  ],
  "Help me pick a look": [
    "Ayúdame a elegir",
    "Me ajuda a escolher",
    "Trouver mon style",
  ],
  "Find an opening": [
    "Ver horarios disponibles",
    "Ver horários livres",
    "Voir les disponibilités",
  ],
  "Match me with an artist": [
    "Recomiéndame a alguien",
    "Indique uma profissional",
    "Trouver une spécialiste",
  ],
  "Hours & directions": [
    "Horario y ubicación",
    "Horários e endereço",
    "Horaires et accès",
  ],
  "Find a nail artist": [
    "Elegir manicurista",
    "Escolher manicure",
    "Choisir une prothésiste",
  ],
  "What do you think?": [
    "¿Qué te parece?",
    "O que você acha?",
    "Qu’en penses-tu ?",
  ],
  "How do I compare looks?": [
    "¿Cómo comparo estilos?",
    "Como comparar visuais?",
    "Comparer les styles",
  ],
  "Soft bridal nails": [
    "Uñas delicadas de novia",
    "Unhas delicadas de noiva",
    "Manucure de mariée",
  ],
  "Bold going-out nails": [
    "Uñas para salir",
    "Unhas para a noite",
    "Ongles de soirée",
  ],
  "Low-maintenance hair": [
    "Cabello fácil de mantener",
    "Cabelo de baixa manutenção",
    "Coiffure facile à vivre",
  ],
  "A polished pedicure": [
    "Pedicura elegante",
    "Pedicure elegante",
    "Beauté des pieds",
  ],
  "First available": [
    "Primera disponible",
    "Primeira disponível",
    "Première disponible",
  ],
  "Another day": ["Otro día", "Outro dia", "Un autre jour"],
  "Any time": ["Cualquier hora", "Qualquer horário", "Toute heure"],
  "Call the salon": [
    "Llamar al salón",
    "Ligar para o salão",
    "Appeler le salon",
  ],
  "Get directions": ["Cómo llegar", "Como chegar", "Itinéraire"],
  "My appointment": ["Mi cita", "Meu agendamento", "Mon rendez-vous"],
  "Check my appointment": [
    "Ver mi cita",
    "Ver meu agendamento",
    "Voir mon rendez-vous",
  ],
  "Cancel my visit": ["Cancelar cita", "Cancelar horário", "Annuler ma visite"],
  Reschedule: ["Cambiar mi cita", "Remarcar", "Déplacer ma visite"],
  "Request a visit": ["Pedir cita", "Agendar", "Prendre rendez-vous"],
  "Meet the team": ["Conocer al equipo", "Conhecer a equipe", "Voir l’équipe"],
  "Nail designer": ["Diseñador de uñas", "Estúdio de unhas", "Studio ongles"],
  "Hair studio": ["Estudio de cabello", "Estúdio de cabelo", "Studio coiffure"],
  "Hair services": [
    "Servicios de cabello",
    "Serviços de cabelo",
    "Prestations coiffure",
  ],
  "Full service menu": [
    "Ver servicios",
    "Ver serviços",
    "Toutes les prestations",
  ],
  "Privacy policy": ["Privacidad", "Privacidade", "Confidentialité"],
  "SMS terms": ["Condiciones de SMS", "Termos de SMS", "Conditions SMS"],
  "Text options": ["Opciones de SMS", "Opções de SMS", "Options SMS"],
  "Share feedback": [
    "Dejar una opinión",
    "Deixar avaliação",
    "Donner mon avis",
  ],
  "Explore the shop": ["Ver la tienda", "Ver a loja", "Voir la boutique"],
  "Our story": ["Nuestra historia", "Nossa história", "Notre histoire"],
  "Browse the gallery": ["Ver galería", "Ver galeria", "Voir la galerie"],
  Gallery: ["Galería", "Galeria", "Galerie"],
  "Hair stylist": ["Equipo de cabello", "Equipe de cabelo", "Équipe coiffure"],
  "Nails + Pedicures": [
    "Uñas y pedicuras",
    "Unhas e pedicure",
    "Ongles et pieds",
  ],
  Hair: ["Cabello", "Cabelo", "Coiffure"],
  "Skin, Facials + Body": [
    "Piel, faciales y cuerpo",
    "Pele, rosto e corpo",
    "Soins visage et corps",
  ],
  "Lashes, Brows + Waxing": [
    "Pestañas, cejas y depilación",
    "Cílios, sobrancelhas e depilação",
    "Cils, sourcils et épilation",
  ],
  "Start over": ["Empezar de nuevo", "Recomeçar", "Recommencer"],
  "Read aloud": ["Escuchar", "Ouvir", "Écouter"],
  "Stop reading": ["Silenciar", "Parar", "Arrêter"],
  Speak: ["Hablar", "Falar", "Parler"],
  "Listening…": ["Escuchando…", "Ouvindo…", "Je t’écoute…"],
  Send: ["Enviar", "Enviar", "Envoyer"],
  "Ask me anything about the salon…": [
    "Pregúntame sobre el salón…",
    "Pergunte sobre o salão…",
    "Une question sur le salon ?",
  ],
  "Check salon times": [
    "Ver disponibilidad",
    "Consultar horários",
    "Voir les créneaux",
  ],
  "Book my current look": [
    "Pedir cita con este diseño",
    "Agendar com este visual",
    "Réserver avec ce style",
  ],
  "Try this look": [
    "Probar este estilo",
    "Experimentar este visual",
    "Essayer ce style",
  ],
  "Checking the salon calendar…": [
    "Consultando la agenda…",
    "Consultando a agenda…",
    "Je vérifie le planning…",
  ],
  "Thinking it through…": [
    "Déjame pensar…",
    "Deixa eu pensar…",
    "Je réfléchis…",
  ],
  "AI style tips": ["Ideas con IA", "Dicas com IA", "Conseils IA"],
  "Style questions and selected looks go to OpenAI. Omit personal details.": [
    "OpenAI recibe consultas de estilo y opciones elegidas. Evita datos personales.",
    "Perguntas de estilo e escolhas vão para a OpenAI. Evite dados pessoais.",
    "Les questions de style et tes choix sont envoyés à OpenAI. Évite les données personnelles.",
  ],
  "Times are in Fort Myers. The salon confirms your request.": [
    "Hora de Fort Myers. El salón confirmará tu solicitud.",
    "Horário de Fort Myers. O salão confirma o pedido.",
    "Heure de Fort Myers. Le salon confirme ta demande.",
  ],
  "Try again when the preview is ready.": [
    "Inténtalo cuando cargue la vista previa.",
    "Tente de novo quando carregar.",
    "Réessaie une fois l’aperçu chargé.",
  ],
  "Voice unavailable on this device.": [
    "Voz no disponible en este dispositivo.",
    "Voz indisponível neste dispositivo.",
    "Voix indisponible sur cet appareil.",
  ],
  "AI tips are offline. I can still help with the menu.": [
    "La IA no está disponible. Te ayudo con los servicios.",
    "A IA está indisponível. Posso ajudar com os serviços.",
    "L’IA est indisponible. Je peux t’aider à choisir une prestation.",
  ],
  "Classic French": [
    "Francesa clásica",
    "Francesinha clássica",
    "French classique",
  ],
  "Glossy red": ["Rojo brillante", "Vermelho brilhante", "Rouge brillant"],
  "Sheer pink": ["Rosa translúcido", "Rosa translúcido", "Rose translucide"],
  "Bare buff": ["Natural pulido", "Natural polido", "Naturel poli"],
  "Copper French bob": [
    "Bob francés cobrizo",
    "Bob francês acobreado",
    "Carré français cuivré",
  ],
};
const labels = [
  ["Manicura", "Manicure", "Manucure"],
  ["Pedicura", "Pedicure", "Pédicure"],
  [
    "Extensiones de acrílico y gel",
    "Alongamento de acrílico e gel",
    "Extensions acrylique et gel",
  ],
  ["Diseño de uñas", "Decoração de unhas", "Nail art personnalisé"],
  [
    "Retoques y reparaciones",
    "Manutenção e reparos",
    "Remplissage et réparations",
  ],
  ["Color y mechas", "Coloração e mechas", "Coloration et mèches"],
  [
    "Cobertura de canas",
    "Cobertura de brancos",
    "Couverture des cheveux blancs",
  ],
  ["Corte y peinado", "Corte e penteado", "Coupe et coiffage"],
  ["Secado y peinado", "Escova", "Brushing"],
  ["Facial Circadia", "Facial Circadia", "Soin du visage Circadia"],
  ["Dermaplaning", "Dermaplaning", "Dermaplaning"],
  ["Tratamientos corporales", "Tratamentos corporais", "Soins du corps"],
  [
    "Extensiones y retoques de pestañas",
    "Extensões e manutenção de cílios",
    "Extensions et retouches de cils",
  ],
  ["Diseño de cejas", "Design de sobrancelhas", "Restructuration des sourcils"],
  ["Depilación facial", "Depilação facial", "Épilation du visage"],
  ["Depilación corporal", "Depilação corporal", "Épilation du corps"],
];
services
  .flatMap((g) => g.items)
  .forEach((s, i) => {
    words[s.name] = labels[i];
  });
const choose = (lang, values) => values?.[{ es: 0, pt: 1, fr: 2 }[lang]];
export function label(key, lang) {
  if (lang !== "en" && key.startsWith("Meet ") && key !== "Meet the team")
    return choose(lang, ["Conoce a ", "Conheça ", "Découvrir "]) + key.slice(5);
  return choose(lang, words[key]) || key;
}
const clean = (q) =>
  q
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
export function detectLanguage(q, current = "en") {
  const s = clean(q);
  if (/\b(english|ingles|anglais)\b/.test(s)) return "en";
  if (/\b(espanol|spanish|espagnol|espanhol)\b/.test(s)) return "es";
  if (/\b(portugues|portuguese|portugais)\b/.test(s)) return "pt";
  if (
    /\b(francais|french language|speak french|in french|en frances|em frances)\b/.test(
      s,
    ) &&
    !/bob|carre/.test(s)
  )
    return "fr";
  if (
    /\b(ola|oi|fecham?|fechamento|que horas|hoje|obrigad[ao]|voce|quero|penteados|servicos|preciso|amanha|quarta|segunda|depois das|salao|fazer|gostei|fale|quem|dias livres|marcar|meu|minha|quinta|escolher|consigo|cabelo|unhas?|onde|salao|tenho|posso|gostaria|amanha|custa|horarios? livres|agendar|cilios|sobrancelhas|sexta|terca|quinta|escova|quanto|voces|abrem|preco|pedicure com)\b/.test(
      s,
    )
  )
    return "pt";
  if (
    /\b(hola|cierran?|cierre|hoy|hasta que hora|peinados|servicios|me llamo|mi nombre|mi numero|mi cita|dime|hablame|horario|cuando|cuestan|despues de las|buen[ao]s|quiero|quisiera|necesito|precio|una|usted|gracias|donde|cuanto|cuesta|cita|unas|pelo|cabello|pedicura|manicura|pestan[ao]s|cejas|tienen|abren|horarios|manana|lunes|martes|miercoles|jueves|viernes|sabado|puedo|quien|recomiendas)\b/.test(
      s,
    ) ||
    /[¿¡]/.test(q)
  )
    return "es";
  if (
    /\b(bonjour|ferme[ezs]?|fermeture|ouverture|coiffures|salut|merci|qui|est.ce|deplacer|annuler|mes|c.est|prestations|lundi|mardi|mercredi|jeudi|dimanche|ou se trouve|vous|je|j.aimerais|une|mes|ouvert|combien|coiffeuse|cheveux|ongles|cils|sourcils|manucure|demain|vendredi|samedi|rendez|horaires|prix|quelle|pourrais|quel|est-ce|conseilles)\b/.test(
      s,
    )
  )
    return "fr";
  if (
    /\b(hi|hello|hey|thanks|can you|i want|what|where|how|when|i need|book|tomorrow|which|show me|how much|do you|please|friday|saturday|monday|tuesday|wednesday|thursday|sunday|opening|hours|directions)\b/.test(
      s,
    )
  )
    return "en";
  return current;
}

// Normalize common salon intents locally. Never send appointment dates or client data to a model.
const phrases = [
  [
    "my name is",
    "me llamo|mi nombre es|meu nome|je m.appelle|mi numero|meu numero|mon numero",
  ],
  [
    "who are you",
    "quien eres|quem e voce|qui es.tu|comment tu t.appelles|como te llamas|qual e seu nome",
  ],
  ["reschedule", "remarcar|reagendar|cambiar mi cita|deplacer mon rendez.vous"],
  ["cancel", "cancelar|anular|annuler"],
  ["my appointment", "mi cita|meu agendamento|mon rendez.vous"],
  [
    "appointment",
    "marcar (um )?horario|agendar (um )?horario|horarios? (libres?|disponibles?|disponiveis)|citas? disponibles|hora livre|horarios? livres?|disponibilidade|marcar hora|rendez.vous disponible",
  ],
  ["hours", "horario de atencion|horario de funcionamento|horarios?|horaires"],
  [
    "close",
    "cierran?|cierre|hasta que hora|fecham?|fechamento|fermez|ferme|fermeture",
  ],
  [
    "open",
    "abri[sr]|abren|abre[m]?|abertos?|abiert[oa]s?|ouvr(ez|e)|ouvert[es]*|ouverture",
  ],
  ["now", "ahora|agora|maintenant"],
  ["closed", "cerrad[oa]s?|fechad[oa]s?|fermee?s?"],
  [
    "directions",
    "ou se trouve|ou est le salon|donde|direccion|ubicacion|como llegar|onde|endereco|como chegar|adresse|ou etes.vous|itineraire",
  ],
  ["phone", "telefono|telefone|telephone|llamar|ligar|appeler"],
  [
    "what is",
    "que incluye|que es|o que inclui|o que e|qu.est.ce que|que comprend|en quoi consiste",
  ],
  [
    "how long",
    "cuanto (tiempo |tarda|dura)|quanto tempo|combien de temps|duree|duracion|duracao",
  ],
  [
    "price",
    "precio[s]?|cuanto|cuesta[s]?|costo|quanto|valor|preco[s]?|custa|combien|prix|tarif[s]?|coute",
  ],
  ["payment", "pagos?|pagar|pagamentos?|paiements?|payer|deposito|acompte"],
  ["sms", "mensajes de texto|mensagens de texto|textos?|notifications?"],
  ["review", "opinion|resena|avaliacao|avis"],
  ["discount", "descuento|desconto|reduction|remise"],
  ["shop", "tienda|loja|boutique"],
  ["privacy", "privacidad|privacidade|confidentialite"],
  ["gallery", "galeria|galerie"],
  ["team members", "equipo|equipe|profesionales|profissionais"],
  ["who is", "quien es|quem e|qui est|hablame de|fale sobre|parle.moi de"],
  ["who", "quien|quem|qui"],
  ["owner", "duena|dona|proprietaire"],
  [
    "appointment",
    "citas?|agendar|reservar|reservas?|agendamento|rendez.vous|reserver|marcar|disponibles?|disponiveis|disponibilit[ey]s?|disponivel|horarios? livres?|creneau[x]?|libre[s]?",
  ],
  ["artist", "tecnic[ao]|artista|especialista|technicienne"],
  ["services", "servicios|servicos|prestations"],
  ["how do i use", "como (uso|usar|utilizar|funciona)|comment utiliser"],
  ["save", "guardar|salvar|enregistrer"],
  ["compare", "comparar|comparer"],
  ["studio", "estudio|estudio de diseno|disenador|estudio virtual"],
  [
    "nail art",
    "diseno de unas|decoracao de unhas|unhas decoradas|art sur ongles",
  ],
  ["pedicure", "pedicura[s]?|pedicure[s]?|pes|pies|pieds"],
  ["manicure", "manicura[s]?|manucure[s]?"],
  ["acrylic", "acrilicas?|acrilico|alongamento|acrylique"],
  ["nails", "unas|unhas|ongles"],
  ["fills", "relleno|manutencao|remplissage"],
  ["nail shapes", "formas de unas|formatos de unhas|formes d.ongles"],
  ["hair colors", "colores de cabello|cores de cabelo|couleurs de cheveux"],
  [
    "hairstyles",
    "peinados|cortes de pelo|cortes de cabello|cortes de cabelo|penteados|coiffures|coupes de cheveux",
  ],
  ["haircut", "corte de (pelo|cabello|cabelo)|corte|coupe"],
  ["gray coverage", "canas|brancos|cheveux blancs"],
  ["highlights", "mechas|meches|reflejos|tinte|coloration|coloracao"],
  ["blowout", "secado|escova|brushing"],
  ["hair", "cabello|pelo|cabelo|cheveux|coiffure"],
  ["facial waxing", "depilacion facial|depilacao facial|epilation du visage"],
  ["body waxing", "depilacion corporal|depilacao corporal|epilation du corps"],
  ["lash", "pestanas|cilios|cils"],
  ["brow", "cejas|sobrancelhas|sourcils"],
  ["skin", "piel|pele|peau"],
  ["facial", "soin du visage|limpieza facial|limpeza de pele"],
  [
    "body treatment",
    "tratamientos? corporales?|tratamentos? corporais|soins? du corps",
  ],
  ["another day", "otro dia|outro dia|un autre jour"],
  ["any time", "cualquier hora|qualquer hora|n.importe quelle heure"],
  ["next week", "proxima semana|semana que vem|semaine prochaine"],
  ["tomorrow", "manana|amanha|demain"],
  ["today", "hoy|hoje|aujourd.hui"],
  ["monday", "lunes|segunda|lundi"],
  ["tuesday", "martes|terca|mardi"],
  ["wednesday", "miercoles|quarta|mercredi"],
  ["thursday", "jueves|quinta|jeudi"],
  ["friday", "viernes|sexta|vendredi"],
  ["saturday", "sabado|samedi"],
  ["sunday", "domingo|dimanche"],
  ["afternoon", "por la tarde|a tarde|apres.midi"],
  ["after", "despues de las|despues de|apos as|depois das|apos|apres"],
  ["before", "antes de las|antes das|avant"],
  ["at", "a las|as|a"],
  ["afternoon", "tarde|apres.midi"],
  ["evening", "noche|noite|soir"],
  ["morning", "matin|manha"],
  [
    "low-maintenance hair",
    "cabello facil de mantener|cabelo de baixa manutencao|coiffure facile a entretenir",
  ],
  [
    "help me pick a look",
    "ayudame a (?:elegir|escoger)(?: un (?:diseno|estilo))?|me ajuda a escolher(?: um visual)?|aide.moi a choisir(?: un look)?",
  ],
  ["wedding", "boda|novia|casamento|noiva|mariage|mariee"],
  ["soft", "suave|delicadas?|discret[ao]s?"],
  ["copper", "cobrizo|acobreado|cuivre"],
  ["french bob", "bob frances|carre francais"],
  ["allergy", "alergia|allergie|infeccion|infeccao|infection"],
].map(([value, source]) => [
  value,
  new RegExp("\\b(?:" + source + ")\\b", "g"),
]);
export function normalizeQuestion(q, lang) {
  if (lang === "en")
    return /^(?:(?:can you )?(?:speak|in|hablas|parles|fala) )?(?:english|ingles|anglais)[?!. ]*$/.test(
      clean(q),
    )
      ? "hello"
      : q;
  let s = clean(q).replace(/[¿¡]/g, "").trim();
  if (
    /^(hola|buenos dias|buenas tardes|ola|oi|bonjour|salut)( zaya)?[!. ]*$/.test(
      s,
    )
  )
    return "hello";
  if (/^(gracias|obrigad[ao]|merci)[! .]*$/.test(s)) return "thanks";
  if (
    /^(?:.*\b(?:hablas|falar|parles|speak|en|em|in) )?(?:espanol|portugues|francais|spanish|portuguese|french)[?!. ]*$/.test(
      s,
    )
  )
    return "hello";
  s = s
    .replace(/por la manana/g, "morning")
    .replace(
      /\b(1[3-9]|2[0-3])(?:h|:)([0-5]\d)?\b/g,
      (_, h, m) => String(h - 12) + ":" + (m || "00") + " pm",
    );
  s = s
    .replace(
      /\b(0?[1-9]|1[0-2])h([0-5]\d)?\b/g,
      (_, h, m) => Number(h) + ":" + (m || "00"),
    )
    .replace(/-feira\b/g, "");
  if (
    /^(?:que servicios|quais (?:os )?servicos|quelles prestations)/.test(s) &&
    !/unas|cabel|ongles|unhas|cheveux|randi|duena|dona|proprietaire/.test(s)
  )
    return "services";
  for (const [to, expr] of phrases) s = s.replace(expr, to + " ");
  return s.replace(/\s+/g, " ").trim();
}

const descriptions = {
  Manicures: [
    "Elige la forma de las uñas y el acabado, con esmalte clásico o gel.",
    "Escolha o formato e o acabamento das unhas com esmalte comum ou gel.",
    "Choisis la forme de tes ongles et la finition, en vernis classique ou en gel.",
  ],
  Pedicures: [
    "Damos forma a las uñas de los pies y renovamos el esmalte.",
    "Modelamos as unhas dos pés e renovamos o esmalte.",
    "On redessine la forme des ongles de tes pieds et on change la couleur du vernis.",
  ],
  "Acrylic & Gel Extensions": [
    "Añade largo con acrílico o gel. Trae una foto de la forma que te gusta.",
    "Ganhe comprimento com acrílico ou gel. Traga uma foto do formato desejado.",
    "Gagne en longueur avec du gel ou de la résine. Apporte une photo de la forme souhaitée.",
  ],
  "Custom Nail Art": [
    "Puedes elegir cromo, brillo o detalles a mano. Dinos cuántas uñas quieres decorar.",
    "Escolha cromado, glitter ou detalhes à mão. Conte quantas unhas quer decorar.",
    "Chrome, paillettes ou motifs peints à la main. Dis-nous combien d’ongles tu veux décorer.",
  ],
  "Fills & Repairs": [
    "Rellenamos el crecimiento o reparamos una uña dañada. Indica qué producto llevas.",
    "Fazemos a manutenção ou reparamos uma unha danificada. Diga qual produto você usa.",
    "On comble la repousse ou on répare un ongle abîmé. Précise le produit que tu portes.",
  ],
  "Color & Highlights": [
    "Cambia el tono completo o ilumina el contorno del rostro y los largos.",
    "Mude a cor toda ou ilumine o contorno do rosto e o comprimento.",
    "Change de couleur ou illumine le contour du visage et les longueurs.",
  ],
  "Gray Coverage": [
    "Cuéntanos cuántas canas quieres cubrir y con qué frecuencia quieres retocar la raíz.",
    "Converse sobre a cobertura dos brancos e a frequência dos retoques na raiz.",
    "Dis-nous quelle couverture des cheveux blancs tu souhaites et à quel rythme retoucher tes racines.",
  ],
  "Cuts & Styling": [
    "Trae una foto y cuéntanos cómo te peinas a diario.",
    "Traga uma foto e conte como usa o cabelo no dia a dia.",
    "Apporte une photo et raconte comment tu te coiffes au quotidien.",
  ],
  Blowouts: [
    "Elige entre un acabado liso y pulido o un toque de volumen y movimiento.",
    "Escolha entre um liso bem polido e um acabamento com volume e movimento.",
    "Choisis entre un brushing lisse ou un fini souple avec du volume.",
  ],
  "Circadia Signature Facials": [
    "La esteticista te ayuda a elegir el tratamiento Circadia según tu piel y tus objetivos.",
    "A esteticista te ajuda a escolher um tratamento Circadia para sua pele e seus objetivos.",
    "L’esthéticienne t’aide à choisir un soin Circadia selon ta peau et tes envies.",
  ],
  Dermaplaning: [
    "Exfoliación superficial para retirar el vello fino del rostro y las células muertas.",
    "Esfoliação superficial que remove pelos finos do rosto e células mortas.",
    "Une exfoliation de surface qui retire le duvet et les cellules mortes.",
  ],
  "Body Treatments": [
    "Llama para hablar de la zona que quieres tratar y las opciones disponibles.",
    "Ligue para conversar sobre a área desejada e os tratamentos disponíveis.",
    "Appelle pour préciser la zone à traiter et découvrir les soins proposés.",
  ],
  "Lash Extensions & Fills": [
    "Elige un juego completo o un relleno para renovar tus extensiones.",
    "Escolha uma aplicação completa ou manutenção das extensões.",
    "Choisis une pose complète ou un remplissage pour rafraîchir tes extensions.",
  ],
  "Brow Shaping": [
    "Primero hablamos del grosor y el arco que te gustan.",
    "Antes de modelar, conversamos sobre a espessura e o arco desejados.",
    "On choisit ensemble l’épaisseur et la courbe avant de redessiner tes sourcils.",
  ],
  "Facial Waxing": [
    "Elige la zona del rostro y menciona cualquier sensibilidad al reservar.",
    "Escolha a área do rosto e mencione qualquer sensibilidade ao agendar.",
    "Choisis les zones du visage et signale toute sensibilité lors de la réservation.",
  ],
  "Body Waxing": [
    "Indica las zonas para que podamos calcular el tiempo necesario.",
    "Diga quais áreas quer depilar para reservarmos tempo suficiente.",
    "Précise les zones à épiler pour prévoir suffisamment de temps.",
  ],
};
const highlights = {
  "randi-jo": [
    "Dueña y cosmetóloga licenciada. Ofrece todo el menú, desde uñas y cabello hasta tratamientos de piel, pestañas, cejas y depilación.",
    "Proprietária e cosmetóloga licenciada. Oferece todos os serviços, de unhas e cabelo a tratamentos de pele, cílios, sobrancelhas e depilação.",
    "Propriétaire et cosmétologue diplômée. Elle propose toutes les prestations, des ongles à la coiffure en passant par les soins de la peau, les cils, les sourcils et l’épilation.",
  ],
  lily: [
    "Te ayuda a elegir entre las últimas tendencias de uñas.",
    "Te ajuda a escolher entre as tendências de unhas.",
    "Elle te guide parmi les tendances du moment pour tes ongles.",
  ],
  taylor: [
    "Diseños de uñas creativos y muy precisos.",
    "Nail art criativa com muita precisão.",
    "Nail art créatif et travail de précision.",
  ],
  sarah: [
    "Pestañas, faciales, dermaplaning y depilación con cera.",
    "Cílios, faciais, dermaplaning e depilação com cera.",
    "Cils, soins du visage, dermaplaning et épilation à la cire.",
  ],
  alisa: [
    "Le encantan el brillo y los detalles elaborados.",
    "Adora glitter e desenhos detalhados.",
    "Elle adore les paillettes et les motifs minutieux.",
  ],
  jesse: [
    "Le encantan las manicuras y pedicuras.",
    "Adora fazer manicure e pedicure.",
    "Elle aime particulièrement les manucures et les pédicures.",
  ],
  rachael: [
    "Diseños de uñas con detalles y citas por la tarde y noche.",
    "Nail art detalhada e horários à noite.",
    "Nail art détaillé et rendez-vous en soirée.",
  ],
  nana: [
    "Desde uñas sencillas hasta diseños divertidos.",
    "De unhas simples a desenhos divertidos.",
    "Des poses épurées aux motifs pleins de fantaisie.",
  ],
  tori: [
    "Le gustan las ideas creativas en cada uña.",
    "Gosta de arte em todas as unhas.",
    "Elle aime créer un motif sur chaque ongle.",
  ],
};

const responses = {
  cuts: [
    "Elige un corte y te preparo una vista previa.",
    "Escolha um corte e eu preparo uma prévia.",
    "Choisis une coupe et je te prépare un aperçu.",
  ],
  shades: [
    "Elige un tono. En Color puedes personalizarlo y probar técnicas como el balayage.",
    "Escolha um tom. Em Color, personalize a cor e experimente técnicas como balayage.",
    "Choisis une nuance. Dans Color, personnalise-la et essaie des techniques comme le balayage.",
  ],
  shapes: [
    "Prueba la forma almendrada, ovalada, cuadrada, coffin o stiletto. El largo va de corto a XL.",
    "Experimente amendoado, oval, quadrado, coffin ou stiletto. O comprimento vai do curto ao XL.",
    "Essaie une forme amande, ovale, carrée, ballerine ou stiletto, du court au XL.",
  ],
  welcome: [
    "¡Hola! Soy Zaya, tu aliada de belleza en Profiles Downtown. Cuéntame qué tienes en mente y te ayudo a elegir el look, la especialista y la hora.",
    "Oi! Sou a Zaya, sua parceira de beleza na Profiles Downtown. Me conta o que você tem em mente e te ajudo a escolher o visual, a profissional e o horário.",
    "Coucou, moi c’est Zaya, ta complice beauté chez Profiles Downtown. Raconte-moi tes envies, on choisit le style, la spécialiste et le créneau ensemble.",
  ],
  hi: [
    "¡Hola, linda! ¿Un retoque sutil o un cambio total?",
    "Oi, meu bem! Quer só dar um toque ou mudar tudo?",
    "Coucou ! Une petite retouche ou on change tout ?",
  ],
  identity: [
    "Soy Zaya, la asistente de belleza con IA del salón. Te ayudo a elegir y consulto la agenda. Tú revisas la solicitud y el salón confirma.",
    "Sou a Zaya, assistente de beleza com IA. Te ajudo a escolher e consulto a agenda. Você revisa o pedido e o salão confirma.",
    "Moi c’est Zaya, la conseillère beauté IA du salon. Je t’aide à choisir et je vérifie les créneaux. Tu valides la demande et le salon confirme.",
  ],
  thanks: [
    "¡Con gusto! ¿Te busco un horario?",
    "Imagina! Quer que eu veja os horários?",
    "Avec plaisir ! Je regarde les créneaux ?",
  ],
  private: [
    "Guarda tus datos personales para el formulario de reserva. No compartas aquí tu enlace privado.",
    "Deixe os dados pessoais para o formulário de agendamento. Guarde seu link privado.",
    "Garde tes coordonnées pour le formulaire et ton lien privé pour toi.",
  ],
  health: [
    "Por seguridad, consulta a un profesional de salud antes de reservar. El salón te puede explicar qué productos utiliza.",
    "Por segurança, consulte um profissional de saúde antes de agendar. O salão pode explicar quais produtos usa.",
    "Par prudence, demande conseil à un professionnel de santé avant de réserver. Le salon peut préciser les produits utilisés.",
  ],
  move: [
    "Llama al salón para cambiar tu cita. Conserva tu horario hasta que te confirmen otro.",
    "Ligue para o salão para remarcar. Mantenha o horário atual até confirmarem o novo.",
    "Appelle le salon pour déplacer ton rendez-vous. Garde ton créneau en attendant la confirmation.",
  ],
  visit: [
    "Abre Mi cita en este dispositivo o usa tu enlace privado. Allí puedes ver el estado o confirmar una cancelación. Si perdiste el enlace, llama al salón.",
    "Abra Meu agendamento neste dispositivo ou use seu link privado para ver o status ou confirmar um cancelamento. Se perdeu o link, ligue para o salão.",
    "Ouvre Mon rendez-vous sur cet appareil ou ton lien privé pour voir le statut ou confirmer une annulation. Si tu as perdu le lien, appelle le salon.",
  ],
  sms: [
    "Los SMS son opcionales. Elige cada tipo por separado. Responde STOP para darte de baja o HELP para recibir ayuda. Tu cita se mantiene.",
    "SMS são opcionais. Escolha cada tipo separadamente. Responda STOP para sair ou HELP para receber ajuda. Seu horário fica mantido.",
    "Les SMS sont facultatifs. Choisis chaque catégorie séparément. Réponds STOP pour te désinscrire ou HELP pour obtenir de l’aide. Ton rendez-vous reste en place.",
  ],
  privacy: [
    "Evita datos personales en el chat. Puedes desactivar las sugerencias de IA para que tus consultas de estilo no se envíen a OpenAI.",
    "Evite dados pessoais no chat. Desative as dicas de IA se preferir que as perguntas de estilo não sejam enviadas à OpenAI.",
    "Évite les données personnelles ici. Désactive les conseils IA pour que tes questions de style ne soient pas transmises à OpenAI.",
  ],
  feedback: [
    "Puedes dejar una reseña en Google o contarle al salón en privado cómo fue tu visita.",
    "Deixe uma avaliação no Google ou conte em particular ao salão como foi sua visita.",
    "Tu peux publier un avis sur Google ou écrire au salon en privé.",
  ],
  discount: [
    "Muestra tu código QR al pagar. El salón verificará la fecha y el servicio. Llama para consultar ofertas o tarjetas de regalo.",
    "Mostre seu QR ao pagar. O salão verifica a validade e o serviço. Ligue para consultar ofertas ou vales.",
    "Montre ton QR code en caisse. Le salon vérifie la date et la prestation. Appelle pour les offres et cartes cadeaux.",
  ],
  payment: [
    "Solicitar cita aquí no requiere pago. El salón confirma el precio final.",
    "Você não paga para solicitar um horário aqui. O salão confirma o valor final.",
    "La demande en ligne est sans paiement. Le salon confirme le tarif final.",
  ],
  shop: [
    "Grit and Glossy vende productos en el salón. La tienda en línea está en preparación.",
    "A Grit and Glossy vende produtos no salão. A loja online está em preparação.",
    "Les produits Grit and Glossy sont en vente au salon. La boutique en ligne est en préparation.",
  ],
  unknown: [
    "Prefiero no adivinar. Llama al salón para confirmarlo.",
    "Prefiro confirmar com o salão. Vale ligar antes de ir.",
    "Je préfère éviter de deviner. Appelle le salon pour vérifier.",
  ],
  social: [
    "Aquí tienes el Instagram y el Facebook del salón y nuestra galería.",
    "Aqui estão o Instagram e o Facebook do salão e a galeria.",
    "Voici les pages Instagram et Facebook du salon et notre galerie.",
  ],
  story: [
    "Randi-Jo es la dueña y cosmetóloga licenciada del salón.",
    "Randi-Jo é a proprietária e cosmetóloga licenciada do salão.",
    "Randi-Jo est la propriétaire et cosmétologue diplômée du salon.",
  ],
  facials: [
    "La guía de Circadia incluye C2O2, Calming, Luxe Lift, Dream, Radiance C y SWiCH. Pregunta a Sarah o a Randi-Jo cuáles están disponibles.",
    "O guia da Circadia inclui C2O2, Calming, Luxe Lift, Dream, Radiance C e SWiCH. Pergunte à Sarah ou à Randi-Jo quais estão disponíveis.",
    "Le guide Circadia présente C2O2, Calming, Luxe Lift, Dream, Radiance C et SWiCH. Demande à Sarah ou à Randi-Jo quels soins sont disponibles.",
  ],
  ownerHours: [
    "El horario personal de Randi-Jo no está publicado. Elige un servicio y una hora y el salón lo confirmará con ella.",
    "Os horários pessoais de Randi-Jo não estão publicados. Escolha um serviço e um horário e o salão confirmará com ela.",
    "Les horaires de Randi-Jo ne sont pas publiés. Choisis une prestation et un horaire et le salon confirmera avec elle.",
  ],
  owner: [
    "Randi-Jo es la dueña y ofrece todos los servicios de uñas, cabello, piel, pestañas, cejas y depilación. El salón confirmará tu horario con ella.",
    "Randi-Jo é a proprietária e oferece todos os serviços de unhas, cabelo, pele, cílios, sobrancelhas e depilação. O salão confirmará seu horário com ela.",
    "Randi-Jo est la propriétaire et propose toutes les prestations pour les ongles, les cheveux, la peau, les cils, les sourcils et l’épilation. Le salon confirmera ton horaire avec elle.",
  ],
  team: [
    "¿Qué te gustaría hacerte? Te ayudo a elegir según la especialidad.",
    "O que você quer fazer? Te ajudo a escolher pela especialidade.",
    "Tu as envie de quoi ? Je te guide selon la spécialité.",
  ],
  gallery: [
    "Elige una imagen de la galería como inspiración para tus uñas.",
    "Escolha uma foto da galeria para inspirar suas unhas.",
    "Choisis une photo de la galerie pour inspirer ta manucure.",
  ],
  toes: [
    "La vista previa muestra manos. Puedo añadir el acabado de tu pedicura a las notas.",
    "O simulador mostra as mãos. Posso incluir o acabamento da pedicure nas observações.",
    "L’aperçu montre les mains. Je peux ajouter la finition de tes pieds aux notes.",
  ],
  selfie: [
    "Puedes probar los peinados en tres modelos. Lleva tu foto al salón como referencia.",
    "Experimente penteados em três modelos. Leve sua foto como referência ao salão.",
    "Trois modèles sont proposés. Apporte ta photo au salon comme référence.",
  ],
  hairGuide: [
    "Elige modelo, corte y color. En Finish ajustas el volumen y el brillo. Guarda tu favorito para compararlo o adjuntarlo a tu solicitud.",
    "Escolha modelo, corte e cor. Em Finish ajuste o volume e o brilho. Salve para comparar ou anexar ao pedido.",
    "Choisis le modèle, la coupe et la couleur. Règle le volume et la brillance dans Finish. Enregistre ton style pour le comparer ou le joindre à ta demande.",
  ],
  nailGuide: [
    "Elige forma, largo y acabado. Toca una uña para editarla. El corazón guarda el diseño en tu dispositivo.",
    "Escolha formato, comprimento e acabamento. Toque em uma unha para editar. O coração salva o visual no aparelho.",
    "Choisis la forme, la longueur et la finition. Touche un ongle pour le modifier. Le cœur enregistre le résultat sur cet appareil.",
  ],
  guide: [
    "Puedes probar uñas o peinados, guardar tu favorito y adjuntarlo a tu solicitud.",
    "Experimente unhas ou cabelo, salve seu favorito e anexe ao pedido.",
    "Essaie une manucure ou une coiffure, enregistre ton choix et joins-le à ta demande.",
  ],
  looks: [
    "¿Qué te apetece? ¿Algo delicado, un toque atrevido o un estilo fácil de mantener?",
    "Qual é a vibe? Algo delicado, mais ousado ou fácil de manter?",
    "Tu préfères un style délicat, audacieux ou facile à entretenir ?",
  ],
  pick: [
    "¿Qué servicio te gustaría? Así puedo consultar la agenda y las tarifas.",
    "Qual serviço você quer? Assim posso consultar horários e valores.",
    "Quelle prestation te tente ? Je vérifie ensuite les horaires et les tarifs.",
  ],
  menu: [
    "Elige una categoría y vemos juntas las opciones.",
    "Escolha uma categoria e vamos ver as opções.",
    "Choisis une catégorie et on explore les options ensemble.",
  ],
  offline: [
    "No pude consultar la agenda. Prueba de nuevo o llama al salón.",
    "Não consegui consultar a agenda. Tente de novo ou ligue para o salão.",
    "Je n’ai pas pu consulter le planning. Réessaie ou appelle le salon.",
  ],
  current: [
    "Me gusta el equilibrio. Si buscas algo más sutil, probaría un brillo suave. ¿Quieres ver otra idea?",
    "Gostei do equilíbrio. Para um resultado mais discreto, eu testaria um brilho suave. Quer outra ideia?",
    "J’aime cet équilibre. Pour un effet plus discret, j’essaierais une brillance douce. On essaie autre chose ?",
  ],
  conflict: [
    "Esa especialista no figura para este servicio. Te muestro las opciones correctas.",
    "Essa profissional não está listada para esse serviço. Veja as opções disponíveis.",
    "Cette spécialiste ne propose pas cette prestation sur le site. Voici les autres choix.",
  ],
  hair: [
    "Randi-Jo ofrece todos los servicios de cabello. Puedes pedir cita con ella o elegir la primera hora disponible.",
    "Randi-Jo oferece todos os serviços de cabelo. Você pode pedir um horário com ela ou escolher o primeiro disponível.",
    "Randi-Jo propose toutes les prestations de coiffure. Tu peux la demander ou choisir le premier créneau disponible.",
  ],
  full: [
    "No encontré coincidencias. Probemos otro día u otra profesional.",
    "Não encontrei um horário compatível. Vamos tentar outro dia ou outra profissional?",
    "Aucun créneau correspondant. On essaie un autre jour ou une autre spécialiste ?",
  ],
  quote: [
    "El precio no está publicado. Llama al salón para confirmarlo.",
    "O preço não está publicado. Ligue para confirmar.",
    "Le prix n’est pas affiché. Appelle le salon pour le vérifier.",
  ],
};
export function localize(step, lang) {
  if (lang === "en") return step;
  const say = (...items) => choose(lang, items),
    msg = (k) => choose(lang, responses[k]);
  const { state, kind, calendar } = step;
  const item = state.service
    ? label(state.service, lang) + " · " + durationFor(state.service) + " min"
    : "";
  const who = state.artist ? " · " + state.artist : "";
  let text = msg(kind);
  if (kind === "hours") text = hoursText(step.hours, lang);
  if (kind === "switch")
    text =
      say(
        "¡Claro! Seguimos en español.",
        "Claro! Vamos continuar em português.",
        "Bien sûr, on continue en français.",
      ) + (item ? "\n" + item + who : "");
  if (kind === "detail")
    text = item + who + "\n" + choose(lang, descriptions[state.service]);
  if (kind === "address") text = contact.address + "\n" + contact.phone;
  if (kind === "profile" || kind === "match") {
    const name = step.links?.[0]?.[1]?.split("/team/")[1]?.split("/")[0];
    const person = profiles.find((p) => p.id === name);
    text =
      kind === "match" &&
      (state.category === "hair" || step.design?.startsWith("/hair"))
        ? msg("hair")
        : person
          ? person.name +
            " · " +
            (choose(lang, highlights[person.id]) ||
              person.services
                .map((k) => label(services.find((g) => g.id === k).name, lang))
                .join(", ") ||
              msg("story"))
          : msg("team");
  }
  if (!text)
    text = step.conflict
      ? msg("conflict")
      : item
        ? item +
          who +
          "\n" +
          say(
            "¿Te busco un horario?",
            "Quer que eu procure um horário?",
            "Je regarde les créneaux ?",
          )
        : msg("pick");
  if (calendar) {
    const day = calendar.date
      ? new Intl.DateTimeFormat(locales[lang], {
          weekday: "long",
          day: "numeric",
          month: "long",
          timeZone: "UTC",
        }).format(new Date(calendar.date + "T12:00Z"))
      : "";
    const price = calendar.price?.match(/\$[\d.]+/)?.[0];
    const alternative = calendar.alternative;
    const reason = calendar.closed
      ? say(
          "Ese día cerramos.",
          "Nesse dia estamos fechados.",
          "Le salon est fermé ce jour-là.",
        )
      : calendar.today
        ? say(
            "Para hoy, llama al salón.",
            "Para hoje, ligue para o salão.",
            "Pour aujourd’hui, appelle le salon.",
          ) +
          " " +
          contact.phone
        : calendar.invalid
          ? say(
              "Elige una fecha en los próximos 90 días.",
              "Escolha uma data nos próximos 90 dias.",
              "Choisis une date dans les 90 prochains jours.",
            )
          : "";
    text = [
      item + who,
      reason,
      price
        ? say("Desde ", "A partir de ", "À partir de ") + price
        : calendar.price
          ? msg("quote")
          : "",
      calendar.empty
        ? msg("full")
        : day
          ? (alternative
              ? say("Otra opción", "Outra opção", "Autre possibilité")
              : state.artist === owner.name
                ? say(
                    "Horario preferido",
                    "Horário preferido",
                    "Horaire souhaité",
                  )
                : say("Disponibilidad", "Horários livres", "Disponibilités")) +
            " · " +
            day +
            " (ET)"
          : step.pricingOnly || calendar.invalid
            ? ""
            : msg("full"),
    ]
      .filter(Boolean)
      .join("\n");
  }
  let advice = step.advice;
  if (advice && !step.generated) {
    advice =
      state.look === "blush"
        ? say(
            "Una francesa fina sobre rosa translúcido deja brillar el anillo.",
            "Uma francesinha fina num rosa translúcido realça a aliança.",
            "Une fine french sur un rose transparent mettra ta bague en valeur.",
          )
        : state.look === "wine"
          ? say(
              "Me encanta el cereza cromado en forma de almendra. ¡Ese reflejo rojo!",
              "Adoro o cromado cereja em unhas amendoadas. O reflexo é lindo!",
              "J’adore le chrome cerise sur des ongles en amande. Quel reflet !",
            )
          : state.service === "Pedicures"
            ? say(
                "Un rojo brillante queda precioso con sandalias de tiras.",
                "Vermelho brilhante fica lindo com sandálias de tiras.",
                "Un rouge brillant est superbe avec des sandales à brides.",
              )
            : state.color === "Copper"
              ? say(
                  "El cobre resalta la línea del bob francés.",
                  "O cobre destaca a linha do bob francês.",
                  "Le cuivré souligne la ligne du carré français.",
                )
              : say(
                  "Mantén tu raíz natural con un balayage suave. Así se nota menos el crecimiento.",
                  "Mantenha a raiz natural com uma balayage suave para disfarçar o crescimento.",
                  "Un balayage doux avec tes racines naturelles rend la repousse plus discrète.",
                );
  }
  if (step.priceLines)
    text =
      step.priceLines +
      "\n" +
      (step.phoneItem
        ? say(
            "Llama al salón para confirmar los detalles.",
            "Ligue para o salão para confirmar os detalhes.",
            "Appelle le salon pour confirmer les détails.",
          )
        : say(
            "Elige un servicio para ver los horarios.",
            "Escolha um serviço para ver os horários.",
            "Choisis une prestation pour voir les horaires.",
          ));
  return { ...step, text, advice };
}
