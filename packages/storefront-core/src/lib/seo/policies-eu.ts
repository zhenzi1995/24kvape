import { brandify } from '@/config/brand';
import type { PolicyDoc, PolicySlug } from '@/lib/seo/policy-types';

const POLICY_DOCS_EU_RAW: Partial<
  Record<string, Partial<Record<PolicySlug, PolicyDoc>>>
> = {
  "de": {
    "privacy": {
      "slug": "privacy",
      "title": "Datenschutzerklärung",
      "description": "Wie {brand} Ihre personenbezogenen Daten beim Online-Einkauf erhebt, nutzt und schützt.",
      "sections": [
        {
          "heading": "Überblick",
          "paragraphs": [
            "{brand} (\"wir\", \"uns\") respektiert Ihre Privatsphäre. Diese Datenschutzerklärung erklärt, welche Informationen wir erheben und wie wir sie verwenden.",
            "Mit einer Bestellung oder Kontoerstellung stimmen Sie diesen Praktiken zu."
          ]
        },
        {
          "heading": "Welche Daten wir erheben",
          "list": [
            "Name, E-Mail, Telefon, Lieferadresse",
            "Bestell- und Zahlungsdaten (keine vollständigen Kartendaten bei Drittanbietern)",
            "Sprache und Versandland",
            "Technische Daten wie IP und Browser",
            "Support-Nachrichten"
          ]
        },
        {
          "heading": "Zwecke",
          "list": [
            "Bestellungen verarbeiten und liefern",
            "Kundensupport und After-Sales",
            "Shop verbessern (soweit erlaubt)",
            "Gesetzliche und Altersprüfungspflichten",
            "Betrugsprävention"
          ]
        },
        {
          "heading": "Cookies",
          "paragraphs": [
            "Wir nutzen Cookies für Warenkorb, Login, Sprache, Analyse und ggf. Marketing. Sie können Cookies im Browser steuern."
          ]
        },
        {
          "heading": "Weitergabe",
          "paragraphs": [
            "Wir teilen Daten nur mit vertrauenswürdigen Partnern (Zahlung, Versand, Analyse) und verkaufen Ihre Daten nicht."
          ]
        },
        {
          "heading": "Kontakt",
          "paragraphs": [
            "Bei Datenschutzfragen kontaktieren Sie den {brand}-Support über Kontakt oder Chat."
          ]
        }
      ]
    },
    "terms": {
      "slug": "terms",
      "title": "Nutzungsbedingungen",
      "description": "Bedingungen für die Nutzung des {brand}-Shops.",
      "sections": [
        {
          "heading": "Vereinbarung",
          "paragraphs": [
            "Diese Nutzungsbedingungen gelten für die Nutzung der Website und Käufe bei {brand}."
          ]
        },
        {
          "heading": "Alter",
          "paragraphs": [
            "Nikotinprodukte sind nur für Erwachsene ab dem gesetzlichen Mindestalter. Bestellungen können bei fehlender Altersprüfung abgelehnt werden."
          ]
        },
        {
          "heading": "Produkte",
          "paragraphs": [
            "Produktbeschreibungen sollen korrekt sein; Bilder sind beispielhaft. Preise können bis zum Checkout ändern."
          ]
        },
        {
          "heading": "Bestellung & Zahlung",
          "paragraphs": [
            "Eine Bestellung ist ein Kaufangebot. Zahlungsmethoden können Online-Zahlung und Nachnahme umfassen."
          ]
        },
        {
          "heading": "Änderungen",
          "paragraphs": [
            "Wir können diese Bedingungen aktualisieren. Die weitere Nutzung gilt als Zustimmung."
          ]
        }
      ]
    },
    "health-privacy": {
      "slug": "health-privacy",
      "title": "Gesundheitsdatenschutz für Verbraucher",
      "description": "Ergänzung zur Datenschutzerklärung für gesundheitsbezogene Verbraucherdaten.",
      "sections": [
        {
          "heading": "Geltungsbereich",
          "paragraphs": [
            "Dieser Hinweis ergänzt die Datenschutzerklärung für gesundheitsbezogene Informationen (z. B. Altersprüfung oder Support-Nachrichten)."
          ]
        },
        {
          "heading": "Verwendung",
          "list": [
            "Altersprüfung wo erforderlich",
            "Beantwortung Ihrer Support-Anfragen",
            "Rechtliche und Sicherheitsverpflichtungen",
            "Kein Verkauf von Gesundheitsdaten"
          ]
        },
        {
          "heading": "Ihre Rechte",
          "paragraphs": [
            "Sie können Auskunft oder Löschung gemäß der Datenschutzerklärung verlangen."
          ]
        }
      ]
    },
    "returns": {
      "slug": "returns",
      "title": "Rückgaben und Rückerstattungen",
      "description": "Rückgabe- und Erstattungsrichtlinie von {brand}.",
      "sections": [
        {
          "heading": "Überblick",
          "paragraphs": [
            "Rückgaben sind bei Verbrauchsgütern/Hygienegründen eingeschränkt."
          ]
        },
        {
          "heading": "Beschädigte Ware",
          "paragraphs": [
            "Bei Ankunftsschäden melden Sie sich mit Bestellnummer und Fotos."
          ]
        },
        {
          "heading": "Nichtzustellung",
          "paragraphs": [
            "Ohne Tracking-Update über 15 Tage können Sie nach Prüfung Erstattung oder Neusendung beantragen."
          ]
        },
        {
          "heading": "Meinungsänderung",
          "paragraphs": [
            "Geöffnete Nikotinprodukte sind in der Regel nicht rückgabefähig."
          ]
        }
      ]
    },
    "faq": {
      "slug": "faq",
      "title": "Hilfe & FAQ",
      "description": "Häufige Fragen zu {brand}, Versand, Zahlung und Rückgabe.",
      "sections": [
        {
          "heading": "Was ist {brand}?",
          "paragraphs": [
            "{brand} ist ein Online-Vape-Shop für originale Einweg-Vapes und Zubehör."
          ]
        },
        {
          "heading": "Wie schnell ist der Versand?",
          "paragraphs": [
            "Lokale Lagerbestellungen werden typisch innerhalb von 24 Stunden versendet, Lieferung oft in ca. 3 Werktagen."
          ]
        },
        {
          "heading": "Welche Zahlungen gibt es?",
          "paragraphs": [
            "Online-Zahlung und Nachnahme wo verfügbar."
          ]
        },
        {
          "heading": "Kann ich zurückgeben?",
          "paragraphs": [
            "Beschädigte Artikel gemäß Rückgabe-/After-Sales-Richtlinie."
          ]
        },
        {
          "heading": "Altersgrenze?",
          "paragraphs": [
            "Nur für Erwachsene im gesetzlichen Alter."
          ]
        }
      ]
    }
  },
  "fr": {
    "privacy": {
      "slug": "privacy",
      "title": "Politique de confidentialité",
      "description": "Comment {brand} collecte, utilise et protège vos données personnelles.",
      "sections": [
        {
          "heading": "Aperçu",
          "paragraphs": [
            "{brand} (\"nous\") respecte votre vie privée. Cette politique explique quelles données nous collectons et comment nous les utilisons.",
            "Passer commande ou créer un compte vaut acceptation de ces pratiques."
          ]
        },
        {
          "heading": "Données collectées",
          "list": [
            "Identité et coordonnées",
            "Informations de commande et paiement",
            "Langue et pays de livraison",
            "Données techniques (IP, navigateur)",
            "Messages au support"
          ]
        },
        {
          "heading": "Finalités",
          "list": [
            "Traiter et livrer les commandes",
            "Support et après-vente",
            "Améliorer le site",
            "Obligations légales et vérification d’âge",
            "Prévention de la fraude"
          ]
        },
        {
          "heading": "Cookies",
          "paragraphs": [
            "Nous utilisons des cookies pour le panier, la connexion, la langue et l’analyse."
          ]
        },
        {
          "heading": "Partage",
          "paragraphs": [
            "Partage uniquement avec des partenaires de confiance. Nous ne vendons pas vos données."
          ]
        },
        {
          "heading": "Contact",
          "paragraphs": [
            "Contactez le support {brand} via Contact ou le chat."
          ]
        }
      ]
    },
    "terms": {
      "slug": "terms",
      "title": "Conditions d’utilisation",
      "description": "Conditions d’utilisation de la boutique {brand}.",
      "sections": [
        {
          "heading": "Accord",
          "paragraphs": [
            "Ces conditions régissent l’usage du site et vos achats."
          ]
        },
        {
          "heading": "Âge",
          "paragraphs": [
            "Produits nicotiniques réservés aux adultes en âge légal."
          ]
        },
        {
          "heading": "Produits",
          "paragraphs": [
            "Descriptions aussi exactes que possible ; images illustratives."
          ]
        },
        {
          "heading": "Commande & paiement",
          "paragraphs": [
            "Une commande est une offre d’achat. Paiement en ligne ou contre remboursement selon disponibilité."
          ]
        },
        {
          "heading": "Modifications",
          "paragraphs": [
            "Nous pouvons mettre à jour ces conditions."
          ]
        }
      ]
    },
    "health-privacy": {
      "slug": "health-privacy",
      "title": "Confidentialité des données de santé",
      "description": "Complément à la politique de confidentialité pour les données de santé.",
      "sections": [
        {
          "heading": "Champ d’application",
          "paragraphs": [
            "Complète la politique de confidentialité pour les informations liées à la santé."
          ]
        },
        {
          "heading": "Utilisation",
          "list": [
            "Vérification d’âge",
            "Réponses au support",
            "Obligations légales",
            "Pas de vente de données de santé"
          ]
        },
        {
          "heading": "Vos droits",
          "paragraphs": [
            "Vous pouvez demander l’accès ou la suppression selon la politique de confidentialité."
          ]
        }
      ]
    },
    "returns": {
      "slug": "returns",
      "title": "Retours et remboursements",
      "description": "Politique de retours {brand}.",
      "sections": [
        {
          "heading": "Aperçu",
          "paragraphs": [
            "Les retours sont limités pour les consommables."
          ]
        },
        {
          "heading": "Articles endommagés",
          "paragraphs": [
            "Contactez-nous avec numéro de commande et photos."
          ]
        },
        {
          "heading": "Non-livraison",
          "paragraphs": [
            "Sans suivi pendant 15 jours, remboursement ou renvoi après enquête."
          ]
        },
        {
          "heading": "Changement d’avis",
          "paragraphs": [
            "Produits nicotiniques ouverts généralement non retournables."
          ]
        }
      ]
    },
    "faq": {
      "slug": "faq",
      "title": "Centre d’aide & FAQ",
      "description": "Questions fréquentes sur {brand}.",
      "sections": [
        {
          "heading": "Qui est {brand} ?",
          "paragraphs": [
            "Boutique en ligne de vapes jetables authentiques."
          ]
        },
        {
          "heading": "Délais de livraison ?",
          "paragraphs": [
            "Expédition souvent sous 24 h, livraison environ 3 jours ouvrés."
          ]
        },
        {
          "heading": "Paiements ?",
          "paragraphs": [
            "Paiement en ligne et contre remboursement selon éligibilité."
          ]
        },
        {
          "heading": "Retours ?",
          "paragraphs": [
            "Articles endommagés selon la politique retours / après-vente."
          ]
        },
        {
          "heading": "Âge minimum ?",
          "paragraphs": [
            "Adultes en âge légal uniquement."
          ]
        }
      ]
    }
  },
  "es": {
    "privacy": {
      "slug": "privacy",
      "title": "Política de privacidad",
      "description": "Cómo {brand} recoge, usa y protege sus datos personales.",
      "sections": [
        {
          "heading": "Resumen",
          "paragraphs": [
            "{brand} respeta su privacidad. Esta política explica qué datos recogemos y cómo los usamos.",
            "Al pedir o crear una cuenta acepta estas prácticas."
          ]
        },
        {
          "heading": "Datos que recogemos",
          "list": [
            "Identidad y contacto",
            "Pedido y pago",
            "Idioma y país de envío",
            "Datos técnicos",
            "Mensajes de soporte"
          ]
        },
        {
          "heading": "Finalidades",
          "list": [
            "Procesar y enviar pedidos",
            "Soporte y posventa",
            "Mejorar la tienda",
            "Obligaciones legales y verificación de edad",
            "Prevención de fraude"
          ]
        },
        {
          "heading": "Cookies",
          "paragraphs": [
            "Usamos cookies para carrito, inicio de sesión, idioma y análisis."
          ]
        },
        {
          "heading": "Cesión",
          "paragraphs": [
            "Solo con socios de confianza. No vendemos sus datos."
          ]
        },
        {
          "heading": "Contacto",
          "paragraphs": [
            "Contacte con el soporte de {brand}."
          ]
        }
      ]
    },
    "terms": {
      "slug": "terms",
      "title": "Términos de uso",
      "description": "Condiciones de uso de {brand}.",
      "sections": [
        {
          "heading": "Acuerdo",
          "paragraphs": [
            "Estos términos rigen el uso del sitio y las compras."
          ]
        },
        {
          "heading": "Edad",
          "paragraphs": [
            "Productos con nicotina solo para adultos de edad legal."
          ]
        },
        {
          "heading": "Productos",
          "paragraphs": [
            "Descripciones precisas; imágenes ilustrativas."
          ]
        },
        {
          "heading": "Pedido y pago",
          "paragraphs": [
            "Un pedido es una oferta de compra. Pago online o contra reembolso si está disponible."
          ]
        },
        {
          "heading": "Cambios",
          "paragraphs": [
            "Podemos actualizar estos términos."
          ]
        }
      ]
    },
    "health-privacy": {
      "slug": "health-privacy",
      "title": "Privacidad de datos de salud",
      "description": "Complemento sobre datos de salud del consumidor.",
      "sections": [
        {
          "heading": "Alcance",
          "paragraphs": [
            "Complementa la política de privacidad para información relacionada con la salud."
          ]
        },
        {
          "heading": "Uso",
          "list": [
            "Verificación de edad",
            "Atención al cliente",
            "Obligaciones legales",
            "No vendemos datos de salud"
          ]
        },
        {
          "heading": "Sus derechos",
          "paragraphs": [
            "Puede solicitar acceso o eliminación según la política de privacidad."
          ]
        }
      ]
    },
    "returns": {
      "slug": "returns",
      "title": "Devoluciones y reembolsos",
      "description": "Política de devoluciones de {brand}.",
      "sections": [
        {
          "heading": "Resumen",
          "paragraphs": [
            "Las devoluciones están limitadas en consumibles."
          ]
        },
        {
          "heading": "Daños",
          "paragraphs": [
            "Contacte con número de pedido y fotos."
          ]
        },
        {
          "heading": "No entrega",
          "paragraphs": [
            "Sin seguimiento 15 días: reembolso o reenvío tras investigación."
          ]
        },
        {
          "heading": "Cambio de opinión",
          "paragraphs": [
            "Productos de nicotina abiertos generalmente no se aceptan."
          ]
        }
      ]
    },
    "faq": {
      "slug": "faq",
      "title": "Centro de ayuda y FAQ",
      "description": "Preguntas frecuentes sobre {brand}.",
      "sections": [
        {
          "heading": "¿Qué es {brand}?",
          "paragraphs": [
            "Tienda online de vapes desechables auténticos."
          ]
        },
        {
          "heading": "¿Envío?",
          "paragraphs": [
            "Envío típico en 24 h; entrega en unos 3 días laborables."
          ]
        },
        {
          "heading": "¿Pagos?",
          "paragraphs": [
            "Pago online y contra reembolso según disponibilidad."
          ]
        },
        {
          "heading": "¿Devoluciones?",
          "paragraphs": [
            "Artículos dañados según política de devoluciones."
          ]
        },
        {
          "heading": "¿Edad?",
          "paragraphs": [
            "Solo adultos de edad legal."
          ]
        }
      ]
    }
  },
  "it": {
    "privacy": {
      "slug": "privacy",
      "title": "Informativa sulla privacy",
      "description": "Come {brand} raccoglie e protegge i dati personali.",
      "sections": [
        {
          "heading": "Panoramica",
          "paragraphs": [
            "{brand} respects your privacy and explains what information we collect and how we use it.",
            "By ordering or creating an account you agree to these practices."
          ]
        },
        {
          "heading": "Dati raccolti",
          "list": [
            "Identity and contact details",
            "Order and payment information",
            "Language and shipping country",
            "Technical data such as IP and browser",
            "Customer support messages"
          ]
        },
        {
          "heading": "Finalità",
          "list": [
            "Process and deliver orders",
            "Customer support and after-sales",
            "Improve the store where permitted",
            "Legal and age-verification duties",
            "Fraud prevention"
          ]
        },
        {
          "heading": "Cookie",
          "paragraphs": [
            "We use cookies for cart, login, language and analytics."
          ]
        },
        {
          "heading": "Condivisione",
          "paragraphs": [
            "We share data only with trusted partners and do not sell your personal information."
          ]
        },
        {
          "heading": "Contatto",
          "paragraphs": [
            "Contact {brand} support via Contact or chat for privacy questions."
          ]
        }
      ]
    },
    "terms": {
      "slug": "terms",
      "title": "Termini di utilizzo",
      "description": "Condizioni di utilizzo del negozio {brand}.",
      "sections": [
        {
          "heading": "Accordo",
          "paragraphs": [
            "These Terms govern your use of the {brand} website and purchases."
          ]
        },
        {
          "heading": "Età",
          "paragraphs": [
            "Nicotine products are for legal-age adults only."
          ]
        },
        {
          "heading": "Prodotti",
          "paragraphs": [
            "We aim for accurate descriptions; images are illustrative."
          ]
        },
        {
          "heading": "Ordine e pagamento",
          "paragraphs": [
            "An order is an offer to buy. Online payment and cash on delivery may be available."
          ]
        },
        {
          "heading": "Modifiche",
          "paragraphs": [
            "We may update these Terms from time to time."
          ]
        }
      ]
    },
    "health-privacy": {
      "slug": "health-privacy",
      "title": "Privacy dei dati sanitari",
      "description": "Integrazione sulla privacy dei dati sanitari.",
      "sections": [
        {
          "heading": "Ambito",
          "paragraphs": [
            "This notice supplements our Privacy Policy for health-related information."
          ]
        },
        {
          "heading": "Utilizzo",
          "list": [
            "Age verification where required",
            "Respond to support requests",
            "Meet legal and safety obligations",
            "Not for selling health data"
          ]
        },
        {
          "heading": "I tuoi diritti",
          "paragraphs": [
            "You may request access or deletion as described in the Privacy Policy."
          ]
        }
      ]
    },
    "returns": {
      "slug": "returns",
      "title": "Resi e rimborsi",
      "description": "Politica di reso {brand}.",
      "sections": [
        {
          "heading": "Panoramica",
          "paragraphs": [
            "Returns are limited for consumable nicotine products."
          ]
        },
        {
          "heading": "Danni",
          "paragraphs": [
            "Contact us with order number and photos if items arrive damaged."
          ]
        },
        {
          "heading": "Mancata consegna",
          "paragraphs": [
            "If tracking has no update for 15 days, you may request a refund or reshipment after investigation."
          ]
        },
        {
          "heading": "Cambio idea",
          "paragraphs": [
            "Opened nicotine products generally cannot be returned for change of mind."
          ]
        }
      ]
    },
    "faq": {
      "slug": "faq",
      "title": "Centro assistenza e FAQ",
      "description": "Domande frequenti su {brand}.",
      "sections": [
        {
          "heading": "Cos’è {brand}?",
          "paragraphs": [
            "{brand} is an online vape shop for genuine disposable vapes and accessories."
          ]
        },
        {
          "heading": "Spedizione?",
          "paragraphs": [
            "Local warehouse orders typically ship within 24 hours; delivery often in about 3 business days."
          ]
        },
        {
          "heading": "Pagamenti?",
          "paragraphs": [
            "Online payment and cash on delivery on eligible orders."
          ]
        },
        {
          "heading": "Resi?",
          "paragraphs": [
            "Damaged items can be returned under our returns and after-sales policies."
          ]
        },
        {
          "heading": "Età?",
          "paragraphs": [
            "Yes. Nicotine products are for legal-age adults only."
          ]
        }
      ]
    }
  },
  "pt": {
    "privacy": {
      "slug": "privacy",
      "title": "Política de privacidade",
      "description": "Como a {brand} recolhe e protege os seus dados.",
      "sections": [
        {
          "heading": "Visão geral",
          "paragraphs": [
            "{brand} respects your privacy and explains what information we collect and how we use it.",
            "By ordering or creating an account you agree to these practices."
          ]
        },
        {
          "heading": "Dados recolhidos",
          "list": [
            "Identity and contact details",
            "Order and payment information",
            "Language and shipping country",
            "Technical data such as IP and browser",
            "Customer support messages"
          ]
        },
        {
          "heading": "Finalidades",
          "list": [
            "Process and deliver orders",
            "Customer support and after-sales",
            "Improve the store where permitted",
            "Legal and age-verification duties",
            "Fraud prevention"
          ]
        },
        {
          "heading": "Cookies",
          "paragraphs": [
            "We use cookies for cart, login, language and analytics."
          ]
        },
        {
          "heading": "Partilha",
          "paragraphs": [
            "We share data only with trusted partners and do not sell your personal information."
          ]
        },
        {
          "heading": "Contacto",
          "paragraphs": [
            "Contact {brand} support via Contact or chat for privacy questions."
          ]
        }
      ]
    },
    "terms": {
      "slug": "terms",
      "title": "Termos de utilização",
      "description": "Condições de utilização da {brand}.",
      "sections": [
        {
          "heading": "Acordo",
          "paragraphs": [
            "These Terms govern your use of the {brand} website and purchases."
          ]
        },
        {
          "heading": "Idade",
          "paragraphs": [
            "Nicotine products are for legal-age adults only."
          ]
        },
        {
          "heading": "Produtos",
          "paragraphs": [
            "We aim for accurate descriptions; images are illustrative."
          ]
        },
        {
          "heading": "Encomenda e pagamento",
          "paragraphs": [
            "An order is an offer to buy. Online payment and cash on delivery may be available."
          ]
        },
        {
          "heading": "Alterações",
          "paragraphs": [
            "We may update these Terms from time to time."
          ]
        }
      ]
    },
    "health-privacy": {
      "slug": "health-privacy",
      "title": "Privacidade de dados de saúde",
      "description": "Complemento sobre dados de saúde.",
      "sections": [
        {
          "heading": "Âmbito",
          "paragraphs": [
            "This notice supplements our Privacy Policy for health-related information."
          ]
        },
        {
          "heading": "Utilização",
          "list": [
            "Age verification where required",
            "Respond to support requests",
            "Meet legal and safety obligations",
            "Not for selling health data"
          ]
        },
        {
          "heading": "Os seus direitos",
          "paragraphs": [
            "You may request access or deletion as described in the Privacy Policy."
          ]
        }
      ]
    },
    "returns": {
      "slug": "returns",
      "title": "Devoluções e reembolsos",
      "description": "Política de devoluções {brand}.",
      "sections": [
        {
          "heading": "Visão geral",
          "paragraphs": [
            "Returns are limited for consumable nicotine products."
          ]
        },
        {
          "heading": "Danos",
          "paragraphs": [
            "Contact us with order number and photos if items arrive damaged."
          ]
        },
        {
          "heading": "Não entrega",
          "paragraphs": [
            "If tracking has no update for 15 days, you may request a refund or reshipment after investigation."
          ]
        },
        {
          "heading": "Mudança de ideias",
          "paragraphs": [
            "Opened nicotine products generally cannot be returned for change of mind."
          ]
        }
      ]
    },
    "faq": {
      "slug": "faq",
      "title": "Centro de ajuda e FAQ",
      "description": "Perguntas frequentes sobre a {brand}.",
      "sections": [
        {
          "heading": "O que é a {brand}?",
          "paragraphs": [
            "{brand} is an online vape shop for genuine disposable vapes and accessories."
          ]
        },
        {
          "heading": "Envio?",
          "paragraphs": [
            "Local warehouse orders typically ship within 24 hours; delivery often in about 3 business days."
          ]
        },
        {
          "heading": "Pagamentos?",
          "paragraphs": [
            "Online payment and cash on delivery on eligible orders."
          ]
        },
        {
          "heading": "Devoluções?",
          "paragraphs": [
            "Damaged items can be returned under our returns and after-sales policies."
          ]
        },
        {
          "heading": "Idade?",
          "paragraphs": [
            "Yes. Nicotine products are for legal-age adults only."
          ]
        }
      ]
    }
  },
  "pl": {
    "privacy": {
      "slug": "privacy",
      "title": "Polityka prywatności",
      "description": "Jak {brand} zbiera i chroni dane osobowe.",
      "sections": [
        {
          "heading": "Przegląd",
          "paragraphs": [
            "{brand} respects your privacy and explains what information we collect and how we use it.",
            "By ordering or creating an account you agree to these practices."
          ]
        },
        {
          "heading": "Zbierane dane",
          "list": [
            "Identity and contact details",
            "Order and payment information",
            "Language and shipping country",
            "Technical data such as IP and browser",
            "Customer support messages"
          ]
        },
        {
          "heading": "Cele",
          "list": [
            "Process and deliver orders",
            "Customer support and after-sales",
            "Improve the store where permitted",
            "Legal and age-verification duties",
            "Fraud prevention"
          ]
        },
        {
          "heading": "Cookies",
          "paragraphs": [
            "We use cookies for cart, login, language and analytics."
          ]
        },
        {
          "heading": "Udostępnianie",
          "paragraphs": [
            "We share data only with trusted partners and do not sell your personal information."
          ]
        },
        {
          "heading": "Kontakt",
          "paragraphs": [
            "Contact {brand} support via Contact or chat for privacy questions."
          ]
        }
      ]
    },
    "terms": {
      "slug": "terms",
      "title": "Warunki użytkowania",
      "description": "Warunki korzystania ze sklepu {brand}.",
      "sections": [
        {
          "heading": "Umowa",
          "paragraphs": [
            "These Terms govern your use of the {brand} website and purchases."
          ]
        },
        {
          "heading": "Wiek",
          "paragraphs": [
            "Nicotine products are for legal-age adults only."
          ]
        },
        {
          "heading": "Produkty",
          "paragraphs": [
            "We aim for accurate descriptions; images are illustrative."
          ]
        },
        {
          "heading": "Zamówienie i płatność",
          "paragraphs": [
            "An order is an offer to buy. Online payment and cash on delivery may be available."
          ]
        },
        {
          "heading": "Zmiany",
          "paragraphs": [
            "We may update these Terms from time to time."
          ]
        }
      ]
    },
    "health-privacy": {
      "slug": "health-privacy",
      "title": "Prywatność danych zdrowotnych",
      "description": "Uzupełnienie polityki prywatności o dane zdrowotne.",
      "sections": [
        {
          "heading": "Zakres",
          "paragraphs": [
            "This notice supplements our Privacy Policy for health-related information."
          ]
        },
        {
          "heading": "Wykorzystanie",
          "list": [
            "Age verification where required",
            "Respond to support requests",
            "Meet legal and safety obligations",
            "Not for selling health data"
          ]
        },
        {
          "heading": "Twoje prawa",
          "paragraphs": [
            "You may request access or deletion as described in the Privacy Policy."
          ]
        }
      ]
    },
    "returns": {
      "slug": "returns",
      "title": "Zwroty i zwroty pieniędzy",
      "description": "Polityka zwrotów {brand}.",
      "sections": [
        {
          "heading": "Przegląd",
          "paragraphs": [
            "Returns are limited for consumable nicotine products."
          ]
        },
        {
          "heading": "Uszkodzenia",
          "paragraphs": [
            "Contact us with order number and photos if items arrive damaged."
          ]
        },
        {
          "heading": "Niedostarczenie",
          "paragraphs": [
            "If tracking has no update for 15 days, you may request a refund or reshipment after investigation."
          ]
        },
        {
          "heading": "Zmiana zdania",
          "paragraphs": [
            "Opened nicotine products generally cannot be returned for change of mind."
          ]
        }
      ]
    },
    "faq": {
      "slug": "faq",
      "title": "Centrum pomocy i FAQ",
      "description": "Częste pytania o {brand}.",
      "sections": [
        {
          "heading": "Czym jest {brand}?",
          "paragraphs": [
            "{brand} is an online vape shop for genuine disposable vapes and accessories."
          ]
        },
        {
          "heading": "Wysyłka?",
          "paragraphs": [
            "Local warehouse orders typically ship within 24 hours; delivery often in about 3 business days."
          ]
        },
        {
          "heading": "Płatności?",
          "paragraphs": [
            "Online payment and cash on delivery on eligible orders."
          ]
        },
        {
          "heading": "Zwroty?",
          "paragraphs": [
            "Damaged items can be returned under our returns and after-sales policies."
          ]
        },
        {
          "heading": "Wiek?",
          "paragraphs": [
            "Yes. Nicotine products are for legal-age adults only."
          ]
        }
      ]
    }
  },
  "cs": {
    "privacy": {
      "slug": "privacy",
      "title": "Zásady ochrany osobních údajů",
      "description": "Jak {brand} shromažďuje a chrání osobní údaje.",
      "sections": [
        {
          "heading": "Přehled",
          "paragraphs": [
            "{brand} respects your privacy and explains what information we collect and how we use it.",
            "By ordering or creating an account you agree to these practices."
          ]
        },
        {
          "heading": "Shromažďovaná data",
          "list": [
            "Identity and contact details",
            "Order and payment information",
            "Language and shipping country",
            "Technical data such as IP and browser",
            "Customer support messages"
          ]
        },
        {
          "heading": "Účely",
          "list": [
            "Process and deliver orders",
            "Customer support and after-sales",
            "Improve the store where permitted",
            "Legal and age-verification duties",
            "Fraud prevention"
          ]
        },
        {
          "heading": "Cookies",
          "paragraphs": [
            "We use cookies for cart, login, language and analytics."
          ]
        },
        {
          "heading": "Sdílení",
          "paragraphs": [
            "We share data only with trusted partners and do not sell your personal information."
          ]
        },
        {
          "heading": "Kontakt",
          "paragraphs": [
            "Contact {brand} support via Contact or chat for privacy questions."
          ]
        }
      ]
    },
    "terms": {
      "slug": "terms",
      "title": "Podmínky použití",
      "description": "Podmínky používání obchodu {brand}.",
      "sections": [
        {
          "heading": "Dohoda",
          "paragraphs": [
            "These Terms govern your use of the {brand} website and purchases."
          ]
        },
        {
          "heading": "Věk",
          "paragraphs": [
            "Nicotine products are for legal-age adults only."
          ]
        },
        {
          "heading": "Produkty",
          "paragraphs": [
            "We aim for accurate descriptions; images are illustrative."
          ]
        },
        {
          "heading": "Objednávka a platba",
          "paragraphs": [
            "An order is an offer to buy. Online payment and cash on delivery may be available."
          ]
        },
        {
          "heading": "Změny",
          "paragraphs": [
            "We may update these Terms from time to time."
          ]
        }
      ]
    },
    "health-privacy": {
      "slug": "health-privacy",
      "title": "Ochrana zdravotních údajů",
      "description": "Doplněk o spotřebitelských zdravotních datech.",
      "sections": [
        {
          "heading": "Rozsah",
          "paragraphs": [
            "This notice supplements our Privacy Policy for health-related information."
          ]
        },
        {
          "heading": "Použití",
          "list": [
            "Age verification where required",
            "Respond to support requests",
            "Meet legal and safety obligations",
            "Not for selling health data"
          ]
        },
        {
          "heading": "Vaše práva",
          "paragraphs": [
            "You may request access or deletion as described in the Privacy Policy."
          ]
        }
      ]
    },
    "returns": {
      "slug": "returns",
      "title": "Vrácení a refundace",
      "description": "Zásady vrácení {brand}.",
      "sections": [
        {
          "heading": "Přehled",
          "paragraphs": [
            "Returns are limited for consumable nicotine products."
          ]
        },
        {
          "heading": "Poškození",
          "paragraphs": [
            "Contact us with order number and photos if items arrive damaged."
          ]
        },
        {
          "heading": "Nedoručení",
          "paragraphs": [
            "If tracking has no update for 15 days, you may request a refund or reshipment after investigation."
          ]
        },
        {
          "heading": "Změna názoru",
          "paragraphs": [
            "Opened nicotine products generally cannot be returned for change of mind."
          ]
        }
      ]
    },
    "faq": {
      "slug": "faq",
      "title": "Centrum nápovědy a FAQ",
      "description": "Časté otázky o {brand}.",
      "sections": [
        {
          "heading": "Co je {brand}?",
          "paragraphs": [
            "{brand} is an online vape shop for genuine disposable vapes and accessories."
          ]
        },
        {
          "heading": "Doprava?",
          "paragraphs": [
            "Local warehouse orders typically ship within 24 hours; delivery often in about 3 business days."
          ]
        },
        {
          "heading": "Platby?",
          "paragraphs": [
            "Online payment and cash on delivery on eligible orders."
          ]
        },
        {
          "heading": "Vrácení?",
          "paragraphs": [
            "Damaged items can be returned under our returns and after-sales policies."
          ]
        },
        {
          "heading": "Věk?",
          "paragraphs": [
            "Yes. Nicotine products are for legal-age adults only."
          ]
        }
      ]
    }
  },
  "hu": {
    "privacy": {
      "slug": "privacy",
      "title": "Adatvédelmi szabályzat",
      "description": "Hogyan gyűjti és védi a {brand} a személyes adatokat.",
      "sections": [
        {
          "heading": "Áttekintés",
          "paragraphs": [
            "{brand} respects your privacy and explains what information we collect and how we use it.",
            "By ordering or creating an account you agree to these practices."
          ]
        },
        {
          "heading": "Gyűjtött adatok",
          "list": [
            "Identity and contact details",
            "Order and payment information",
            "Language and shipping country",
            "Technical data such as IP and browser",
            "Customer support messages"
          ]
        },
        {
          "heading": "Célok",
          "list": [
            "Process and deliver orders",
            "Customer support and after-sales",
            "Improve the store where permitted",
            "Legal and age-verification duties",
            "Fraud prevention"
          ]
        },
        {
          "heading": "Cookie-k",
          "paragraphs": [
            "We use cookies for cart, login, language and analytics."
          ]
        },
        {
          "heading": "Megosztás",
          "paragraphs": [
            "We share data only with trusted partners and do not sell your personal information."
          ]
        },
        {
          "heading": "Kapcsolat",
          "paragraphs": [
            "Contact {brand} support via Contact or chat for privacy questions."
          ]
        }
      ]
    },
    "terms": {
      "slug": "terms",
      "title": "Felhasználási feltételek",
      "description": "A {brand} bolt használati feltételei.",
      "sections": [
        {
          "heading": "Megállapodás",
          "paragraphs": [
            "These Terms govern your use of the {brand} website and purchases."
          ]
        },
        {
          "heading": "Életkor",
          "paragraphs": [
            "Nicotine products are for legal-age adults only."
          ]
        },
        {
          "heading": "Termékek",
          "paragraphs": [
            "We aim for accurate descriptions; images are illustrative."
          ]
        },
        {
          "heading": "Rendelés és fizetés",
          "paragraphs": [
            "An order is an offer to buy. Online payment and cash on delivery may be available."
          ]
        },
        {
          "heading": "Változások",
          "paragraphs": [
            "We may update these Terms from time to time."
          ]
        }
      ]
    },
    "health-privacy": {
      "slug": "health-privacy",
      "title": "Egészségügyi adatok védelme",
      "description": "Kiegészítés az egészségügyi fogyasztói adatokról.",
      "sections": [
        {
          "heading": "Hatály",
          "paragraphs": [
            "This notice supplements our Privacy Policy for health-related information."
          ]
        },
        {
          "heading": "Használat",
          "list": [
            "Age verification where required",
            "Respond to support requests",
            "Meet legal and safety obligations",
            "Not for selling health data"
          ]
        },
        {
          "heading": "Az Ön jogai",
          "paragraphs": [
            "You may request access or deletion as described in the Privacy Policy."
          ]
        }
      ]
    },
    "returns": {
      "slug": "returns",
      "title": "Visszaküldés és visszatérítés",
      "description": "{brand} visszaküldési szabályzat.",
      "sections": [
        {
          "heading": "Áttekintés",
          "paragraphs": [
            "Returns are limited for consumable nicotine products."
          ]
        },
        {
          "heading": "Sérülés",
          "paragraphs": [
            "Contact us with order number and photos if items arrive damaged."
          ]
        },
        {
          "heading": "Nem kézbesítés",
          "paragraphs": [
            "If tracking has no update for 15 days, you may request a refund or reshipment after investigation."
          ]
        },
        {
          "heading": "Meggondolás",
          "paragraphs": [
            "Opened nicotine products generally cannot be returned for change of mind."
          ]
        }
      ]
    },
    "faq": {
      "slug": "faq",
      "title": "Súgó és FAQ",
      "description": "Gyakori kérdések a {brand}-ről.",
      "sections": [
        {
          "heading": "Mi a {brand}?",
          "paragraphs": [
            "{brand} is an online vape shop for genuine disposable vapes and accessories."
          ]
        },
        {
          "heading": "Szállítás?",
          "paragraphs": [
            "Local warehouse orders typically ship within 24 hours; delivery often in about 3 business days."
          ]
        },
        {
          "heading": "Fizetés?",
          "paragraphs": [
            "Online payment and cash on delivery on eligible orders."
          ]
        },
        {
          "heading": "Visszaküldés?",
          "paragraphs": [
            "Damaged items can be returned under our returns and after-sales policies."
          ]
        },
        {
          "heading": "Korhatár?",
          "paragraphs": [
            "Yes. Nicotine products are for legal-age adults only."
          ]
        }
      ]
    }
  },
  "ro": {
    "privacy": {
      "slug": "privacy",
      "title": "Politica de confidențialitate",
      "description": "Cum colectează și protejează {brand} datele personale.",
      "sections": [
        {
          "heading": "Prezentare",
          "paragraphs": [
            "{brand} respects your privacy and explains what information we collect and how we use it.",
            "By ordering or creating an account you agree to these practices."
          ]
        },
        {
          "heading": "Date colectate",
          "list": [
            "Identity and contact details",
            "Order and payment information",
            "Language and shipping country",
            "Technical data such as IP and browser",
            "Customer support messages"
          ]
        },
        {
          "heading": "Scopuri",
          "list": [
            "Process and deliver orders",
            "Customer support and after-sales",
            "Improve the store where permitted",
            "Legal and age-verification duties",
            "Fraud prevention"
          ]
        },
        {
          "heading": "Cookie-uri",
          "paragraphs": [
            "We use cookies for cart, login, language and analytics."
          ]
        },
        {
          "heading": "Partajare",
          "paragraphs": [
            "We share data only with trusted partners and do not sell your personal information."
          ]
        },
        {
          "heading": "Contact",
          "paragraphs": [
            "Contact {brand} support via Contact or chat for privacy questions."
          ]
        }
      ]
    },
    "terms": {
      "slug": "terms",
      "title": "Termeni de utilizare",
      "description": "Condițiile de utilizare ale magazinului {brand}.",
      "sections": [
        {
          "heading": "Acord",
          "paragraphs": [
            "These Terms govern your use of the {brand} website and purchases."
          ]
        },
        {
          "heading": "Vârstă",
          "paragraphs": [
            "Nicotine products are for legal-age adults only."
          ]
        },
        {
          "heading": "Produse",
          "paragraphs": [
            "We aim for accurate descriptions; images are illustrative."
          ]
        },
        {
          "heading": "Comandă și plată",
          "paragraphs": [
            "An order is an offer to buy. Online payment and cash on delivery may be available."
          ]
        },
        {
          "heading": "Modificări",
          "paragraphs": [
            "We may update these Terms from time to time."
          ]
        }
      ]
    },
    "health-privacy": {
      "slug": "health-privacy",
      "title": "Confidențialitatea datelor de sănătate",
      "description": "Completare privind datele de sănătate.",
      "sections": [
        {
          "heading": "Domeniu",
          "paragraphs": [
            "This notice supplements our Privacy Policy for health-related information."
          ]
        },
        {
          "heading": "Utilizare",
          "list": [
            "Age verification where required",
            "Respond to support requests",
            "Meet legal and safety obligations",
            "Not for selling health data"
          ]
        },
        {
          "heading": "Drepturile dvs.",
          "paragraphs": [
            "You may request access or deletion as described in the Privacy Policy."
          ]
        }
      ]
    },
    "returns": {
      "slug": "returns",
      "title": "Retururi și rambursări",
      "description": "Politica de retur {brand}.",
      "sections": [
        {
          "heading": "Prezentare",
          "paragraphs": [
            "Returns are limited for consumable nicotine products."
          ]
        },
        {
          "heading": "Deteriorare",
          "paragraphs": [
            "Contact us with order number and photos if items arrive damaged."
          ]
        },
        {
          "heading": "Nelivrare",
          "paragraphs": [
            "If tracking has no update for 15 days, you may request a refund or reshipment after investigation."
          ]
        },
        {
          "heading": "Schimbare de părere",
          "paragraphs": [
            "Opened nicotine products generally cannot be returned for change of mind."
          ]
        }
      ]
    },
    "faq": {
      "slug": "faq",
      "title": "Centru de ajutor și FAQ",
      "description": "Întrebări frecvente despre {brand}.",
      "sections": [
        {
          "heading": "Ce este {brand}?",
          "paragraphs": [
            "{brand} is an online vape shop for genuine disposable vapes and accessories."
          ]
        },
        {
          "heading": "Livrare?",
          "paragraphs": [
            "Local warehouse orders typically ship within 24 hours; delivery often in about 3 business days."
          ]
        },
        {
          "heading": "Plăți?",
          "paragraphs": [
            "Online payment and cash on delivery on eligible orders."
          ]
        },
        {
          "heading": "Retururi?",
          "paragraphs": [
            "Damaged items can be returned under our returns and after-sales policies."
          ]
        },
        {
          "heading": "Vârstă?",
          "paragraphs": [
            "Yes. Nicotine products are for legal-age adults only."
          ]
        }
      ]
    }
  },
  "bg": {
    "privacy": {
      "slug": "privacy",
      "title": "Политика за поверителност",
      "description": "Как {brand} събира и защитава лични данни.",
      "sections": [
        {
          "heading": "Преглед",
          "paragraphs": [
            "{brand} respects your privacy and explains what information we collect and how we use it.",
            "By ordering or creating an account you agree to these practices."
          ]
        },
        {
          "heading": "Събирани данни",
          "list": [
            "Identity and contact details",
            "Order and payment information",
            "Language and shipping country",
            "Technical data such as IP and browser",
            "Customer support messages"
          ]
        },
        {
          "heading": "Цели",
          "list": [
            "Process and deliver orders",
            "Customer support and after-sales",
            "Improve the store where permitted",
            "Legal and age-verification duties",
            "Fraud prevention"
          ]
        },
        {
          "heading": "Бисквитки",
          "paragraphs": [
            "We use cookies for cart, login, language and analytics."
          ]
        },
        {
          "heading": "Споделяне",
          "paragraphs": [
            "We share data only with trusted partners and do not sell your personal information."
          ]
        },
        {
          "heading": "Контакт",
          "paragraphs": [
            "Contact {brand} support via Contact or chat for privacy questions."
          ]
        }
      ]
    },
    "terms": {
      "slug": "terms",
      "title": "Условия за ползване",
      "description": "Условия за ползване на магазина {brand}.",
      "sections": [
        {
          "heading": "Споразумение",
          "paragraphs": [
            "These Terms govern your use of the {brand} website and purchases."
          ]
        },
        {
          "heading": "Възраст",
          "paragraphs": [
            "Nicotine products are for legal-age adults only."
          ]
        },
        {
          "heading": "Продукти",
          "paragraphs": [
            "We aim for accurate descriptions; images are illustrative."
          ]
        },
        {
          "heading": "Поръчка и плащане",
          "paragraphs": [
            "An order is an offer to buy. Online payment and cash on delivery may be available."
          ]
        },
        {
          "heading": "Промени",
          "paragraphs": [
            "We may update these Terms from time to time."
          ]
        }
      ]
    },
    "health-privacy": {
      "slug": "health-privacy",
      "title": "Поверителност на здравни данни",
      "description": "Допълнение за здравни потребителски данни.",
      "sections": [
        {
          "heading": "Обхват",
          "paragraphs": [
            "This notice supplements our Privacy Policy for health-related information."
          ]
        },
        {
          "heading": "Използване",
          "list": [
            "Age verification where required",
            "Respond to support requests",
            "Meet legal and safety obligations",
            "Not for selling health data"
          ]
        },
        {
          "heading": "Вашите права",
          "paragraphs": [
            "You may request access or deletion as described in the Privacy Policy."
          ]
        }
      ]
    },
    "returns": {
      "slug": "returns",
      "title": "Връщания и възстановявания",
      "description": "Политика за връщане на {brand}.",
      "sections": [
        {
          "heading": "Преглед",
          "paragraphs": [
            "Returns are limited for consumable nicotine products."
          ]
        },
        {
          "heading": "Повреда",
          "paragraphs": [
            "Contact us with order number and photos if items arrive damaged."
          ]
        },
        {
          "heading": "Недоставяне",
          "paragraphs": [
            "If tracking has no update for 15 days, you may request a refund or reshipment after investigation."
          ]
        },
        {
          "heading": "Промяна на мнение",
          "paragraphs": [
            "Opened nicotine products generally cannot be returned for change of mind."
          ]
        }
      ]
    },
    "faq": {
      "slug": "faq",
      "title": "Помощен център и FAQ",
      "description": "Често задавани въпроси за {brand}.",
      "sections": [
        {
          "heading": "Какво е {brand}?",
          "paragraphs": [
            "{brand} is an online vape shop for genuine disposable vapes and accessories."
          ]
        },
        {
          "heading": "Доставка?",
          "paragraphs": [
            "Local warehouse orders typically ship within 24 hours; delivery often in about 3 business days."
          ]
        },
        {
          "heading": "Плащания?",
          "paragraphs": [
            "Online payment and cash on delivery on eligible orders."
          ]
        },
        {
          "heading": "Връщания?",
          "paragraphs": [
            "Damaged items can be returned under our returns and after-sales policies."
          ]
        },
        {
          "heading": "Възраст?",
          "paragraphs": [
            "Yes. Nicotine products are for legal-age adults only."
          ]
        }
      ]
    }
  },
  "sl": {
    "privacy": {
      "slug": "privacy",
      "title": "Politika zasebnosti",
      "description": "Kako {brand} zbira in ščiti osebne podatke.",
      "sections": [
        {
          "heading": "Pregled",
          "paragraphs": [
            "{brand} respects your privacy and explains what information we collect and how we use it.",
            "By ordering or creating an account you agree to these practices."
          ]
        },
        {
          "heading": "Zbrani podatki",
          "list": [
            "Identity and contact details",
            "Order and payment information",
            "Language and shipping country",
            "Technical data such as IP and browser",
            "Customer support messages"
          ]
        },
        {
          "heading": "Nameni",
          "list": [
            "Process and deliver orders",
            "Customer support and after-sales",
            "Improve the store where permitted",
            "Legal and age-verification duties",
            "Fraud prevention"
          ]
        },
        {
          "heading": "Piškotki",
          "paragraphs": [
            "We use cookies for cart, login, language and analytics."
          ]
        },
        {
          "heading": "Deljenje",
          "paragraphs": [
            "We share data only with trusted partners and do not sell your personal information."
          ]
        },
        {
          "heading": "Kontakt",
          "paragraphs": [
            "Contact {brand} support via Contact or chat for privacy questions."
          ]
        }
      ]
    },
    "terms": {
      "slug": "terms",
      "title": "Pogoji uporabe",
      "description": "Pogoji uporabe trgovine {brand}.",
      "sections": [
        {
          "heading": "Sporazum",
          "paragraphs": [
            "These Terms govern your use of the {brand} website and purchases."
          ]
        },
        {
          "heading": "Starost",
          "paragraphs": [
            "Nicotine products are for legal-age adults only."
          ]
        },
        {
          "heading": "Izdelki",
          "paragraphs": [
            "We aim for accurate descriptions; images are illustrative."
          ]
        },
        {
          "heading": "Naročilo in plačilo",
          "paragraphs": [
            "An order is an offer to buy. Online payment and cash on delivery may be available."
          ]
        },
        {
          "heading": "Spremembe",
          "paragraphs": [
            "We may update these Terms from time to time."
          ]
        }
      ]
    },
    "health-privacy": {
      "slug": "health-privacy",
      "title": "Zasebnost zdravstvenih podatkov",
      "description": "Dopolnilo o zdravstvenih podatkih potrošnikov.",
      "sections": [
        {
          "heading": "Obseg",
          "paragraphs": [
            "This notice supplements our Privacy Policy for health-related information."
          ]
        },
        {
          "heading": "Uporaba",
          "list": [
            "Age verification where required",
            "Respond to support requests",
            "Meet legal and safety obligations",
            "Not for selling health data"
          ]
        },
        {
          "heading": "Vaše pravice",
          "paragraphs": [
            "You may request access or deletion as described in the Privacy Policy."
          ]
        }
      ]
    },
    "returns": {
      "slug": "returns",
      "title": "Vračila in povračila",
      "description": "Politika vračil {brand}.",
      "sections": [
        {
          "heading": "Pregled",
          "paragraphs": [
            "Returns are limited for consumable nicotine products."
          ]
        },
        {
          "heading": "Poškodbe",
          "paragraphs": [
            "Contact us with order number and photos if items arrive damaged."
          ]
        },
        {
          "heading": "Nedostava",
          "paragraphs": [
            "If tracking has no update for 15 days, you may request a refund or reshipment after investigation."
          ]
        },
        {
          "heading": "Sprememba mnenja",
          "paragraphs": [
            "Opened nicotine products generally cannot be returned for change of mind."
          ]
        }
      ]
    },
    "faq": {
      "slug": "faq",
      "title": "Center za pomoč in FAQ",
      "description": "Pogosta vprašanja o {brand}.",
      "sections": [
        {
          "heading": "Kaj je {brand}?",
          "paragraphs": [
            "{brand} is an online vape shop for genuine disposable vapes and accessories."
          ]
        },
        {
          "heading": "Dostava?",
          "paragraphs": [
            "Local warehouse orders typically ship within 24 hours; delivery often in about 3 business days."
          ]
        },
        {
          "heading": "Plačila?",
          "paragraphs": [
            "Online payment and cash on delivery on eligible orders."
          ]
        },
        {
          "heading": "Vračila?",
          "paragraphs": [
            "Damaged items can be returned under our returns and after-sales policies."
          ]
        },
        {
          "heading": "Starost?",
          "paragraphs": [
            "Yes. Nicotine products are for legal-age adults only."
          ]
        }
      ]
    }
  },
  "sk": {
    "privacy": {
      "slug": "privacy",
      "title": "Zásady ochrany osobných údajov",
      "description": "Ako {brand} zhromažďuje a chráni osobné údaje.",
      "sections": [
        {
          "heading": "Prehľad",
          "paragraphs": [
            "{brand} respects your privacy and explains what information we collect and how we use it.",
            "By ordering or creating an account you agree to these practices."
          ]
        },
        {
          "heading": "Zhromažďované údaje",
          "list": [
            "Identity and contact details",
            "Order and payment information",
            "Language and shipping country",
            "Technical data such as IP and browser",
            "Customer support messages"
          ]
        },
        {
          "heading": "Účely",
          "list": [
            "Process and deliver orders",
            "Customer support and after-sales",
            "Improve the store where permitted",
            "Legal and age-verification duties",
            "Fraud prevention"
          ]
        },
        {
          "heading": "Cookies",
          "paragraphs": [
            "We use cookies for cart, login, language and analytics."
          ]
        },
        {
          "heading": "Zdieľanie",
          "paragraphs": [
            "We share data only with trusted partners and do not sell your personal information."
          ]
        },
        {
          "heading": "Kontakt",
          "paragraphs": [
            "Contact {brand} support via Contact or chat for privacy questions."
          ]
        }
      ]
    },
    "terms": {
      "slug": "terms",
      "title": "Podmienky používania",
      "description": "Podmienky používania obchodu {brand}.",
      "sections": [
        {
          "heading": "Dohoda",
          "paragraphs": [
            "These Terms govern your use of the {brand} website and purchases."
          ]
        },
        {
          "heading": "Vek",
          "paragraphs": [
            "Nicotine products are for legal-age adults only."
          ]
        },
        {
          "heading": "Produkty",
          "paragraphs": [
            "We aim for accurate descriptions; images are illustrative."
          ]
        },
        {
          "heading": "Objednávka a platba",
          "paragraphs": [
            "An order is an offer to buy. Online payment and cash on delivery may be available."
          ]
        },
        {
          "heading": "Zmeny",
          "paragraphs": [
            "We may update these Terms from time to time."
          ]
        }
      ]
    },
    "health-privacy": {
      "slug": "health-privacy",
      "title": "Ochrana zdravotných údajov",
      "description": "Doplnok o spotrebiteľských zdravotných údajoch.",
      "sections": [
        {
          "heading": "Rozsah",
          "paragraphs": [
            "This notice supplements our Privacy Policy for health-related information."
          ]
        },
        {
          "heading": "Použitie",
          "list": [
            "Age verification where required",
            "Respond to support requests",
            "Meet legal and safety obligations",
            "Not for selling health data"
          ]
        },
        {
          "heading": "Vaše práva",
          "paragraphs": [
            "You may request access or deletion as described in the Privacy Policy."
          ]
        }
      ]
    },
    "returns": {
      "slug": "returns",
      "title": "Vrátenie a refundácie",
      "description": "Zásady vrátenia {brand}.",
      "sections": [
        {
          "heading": "Prehľad",
          "paragraphs": [
            "Returns are limited for consumable nicotine products."
          ]
        },
        {
          "heading": "Poškodenie",
          "paragraphs": [
            "Contact us with order number and photos if items arrive damaged."
          ]
        },
        {
          "heading": "Nedoručenie",
          "paragraphs": [
            "If tracking has no update for 15 days, you may request a refund or reshipment after investigation."
          ]
        },
        {
          "heading": "Zmena názoru",
          "paragraphs": [
            "Opened nicotine products generally cannot be returned for change of mind."
          ]
        }
      ]
    },
    "faq": {
      "slug": "faq",
      "title": "Centrum pomoci a FAQ",
      "description": "Časté otázky o {brand}.",
      "sections": [
        {
          "heading": "Čo je {brand}?",
          "paragraphs": [
            "{brand} is an online vape shop for genuine disposable vapes and accessories."
          ]
        },
        {
          "heading": "Doprava?",
          "paragraphs": [
            "Local warehouse orders typically ship within 24 hours; delivery often in about 3 business days."
          ]
        },
        {
          "heading": "Platby?",
          "paragraphs": [
            "Online payment and cash on delivery on eligible orders."
          ]
        },
        {
          "heading": "Vrátenie?",
          "paragraphs": [
            "Damaged items can be returned under our returns and after-sales policies."
          ]
        },
        {
          "heading": "Vek?",
          "paragraphs": [
            "Yes. Nicotine products are for legal-age adults only."
          ]
        }
      ]
    }
  },
  "hr": {
    "privacy": {
      "slug": "privacy",
      "title": "Politika privatnosti",
      "description": "Kako {brand} prikuplja i štiti osobne podatke.",
      "sections": [
        {
          "heading": "Pregled",
          "paragraphs": [
            "{brand} respects your privacy and explains what information we collect and how we use it.",
            "By ordering or creating an account you agree to these practices."
          ]
        },
        {
          "heading": "Prikupljeni podaci",
          "list": [
            "Identity and contact details",
            "Order and payment information",
            "Language and shipping country",
            "Technical data such as IP and browser",
            "Customer support messages"
          ]
        },
        {
          "heading": "Svrhe",
          "list": [
            "Process and deliver orders",
            "Customer support and after-sales",
            "Improve the store where permitted",
            "Legal and age-verification duties",
            "Fraud prevention"
          ]
        },
        {
          "heading": "Kolačići",
          "paragraphs": [
            "We use cookies for cart, login, language and analytics."
          ]
        },
        {
          "heading": "Dijeljenje",
          "paragraphs": [
            "We share data only with trusted partners and do not sell your personal information."
          ]
        },
        {
          "heading": "Kontakt",
          "paragraphs": [
            "Contact {brand} support via Contact or chat for privacy questions."
          ]
        }
      ]
    },
    "terms": {
      "slug": "terms",
      "title": "Uvjeti korištenja",
      "description": "Uvjeti korištenja trgovine {brand}.",
      "sections": [
        {
          "heading": "Sporazum",
          "paragraphs": [
            "These Terms govern your use of the {brand} website and purchases."
          ]
        },
        {
          "heading": "Dob",
          "paragraphs": [
            "Nicotine products are for legal-age adults only."
          ]
        },
        {
          "heading": "Proizvodi",
          "paragraphs": [
            "We aim for accurate descriptions; images are illustrative."
          ]
        },
        {
          "heading": "Narudžba i plaćanje",
          "paragraphs": [
            "An order is an offer to buy. Online payment and cash on delivery may be available."
          ]
        },
        {
          "heading": "Promjene",
          "paragraphs": [
            "We may update these Terms from time to time."
          ]
        }
      ]
    },
    "health-privacy": {
      "slug": "health-privacy",
      "title": "Privatnost zdravstvenih podataka",
      "description": "Dopuna o zdravstvenim podacima potrošača.",
      "sections": [
        {
          "heading": "Opseg",
          "paragraphs": [
            "This notice supplements our Privacy Policy for health-related information."
          ]
        },
        {
          "heading": "Upotreba",
          "list": [
            "Age verification where required",
            "Respond to support requests",
            "Meet legal and safety obligations",
            "Not for selling health data"
          ]
        },
        {
          "heading": "Vaša prava",
          "paragraphs": [
            "You may request access or deletion as described in the Privacy Policy."
          ]
        }
      ]
    },
    "returns": {
      "slug": "returns",
      "title": "Povrati i refundacije",
      "description": "Politika povrata {brand}.",
      "sections": [
        {
          "heading": "Pregled",
          "paragraphs": [
            "Returns are limited for consumable nicotine products."
          ]
        },
        {
          "heading": "Oštećenje",
          "paragraphs": [
            "Contact us with order number and photos if items arrive damaged."
          ]
        },
        {
          "heading": "Nedostava",
          "paragraphs": [
            "If tracking has no update for 15 days, you may request a refund or reshipment after investigation."
          ]
        },
        {
          "heading": "Promjena mišljenja",
          "paragraphs": [
            "Opened nicotine products generally cannot be returned for change of mind."
          ]
        }
      ]
    },
    "faq": {
      "slug": "faq",
      "title": "Centar za pomoć i FAQ",
      "description": "Česta pitanja o {brand}.",
      "sections": [
        {
          "heading": "Što je {brand}?",
          "paragraphs": [
            "{brand} is an online vape shop for genuine disposable vapes and accessories."
          ]
        },
        {
          "heading": "Dostava?",
          "paragraphs": [
            "Local warehouse orders typically ship within 24 hours; delivery often in about 3 business days."
          ]
        },
        {
          "heading": "Plaćanja?",
          "paragraphs": [
            "Online payment and cash on delivery on eligible orders."
          ]
        },
        {
          "heading": "Povrati?",
          "paragraphs": [
            "Damaged items can be returned under our returns and after-sales policies."
          ]
        },
        {
          "heading": "Dob?",
          "paragraphs": [
            "Yes. Nicotine products are for legal-age adults only."
          ]
        }
      ]
    }
  }
} as const;

export const POLICY_DOCS_EU = brandify(POLICY_DOCS_EU_RAW);
