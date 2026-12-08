import type { IHotelImportOptions } from './HotelImport.d'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export const PASTE_PLACEHOLDER = '{ "hotels": [ { "name": "…", "country": "egypt", "resort": "…" } ] }'

export const ACCEPT = '.json,application/json,text/plain'

export const LINE_CLIP = 140

export const IMPORT_FAILURES = ['no_file', 'bad_json', 'empty', 'too_many', 'expired']

export const RESULT_FAILURES = ['invalid', 'exists', 'gone', 'conflict', 'error']

export const LINE_ORDER = [
  'name', 'altNames', 'kind', 'stars', 'country', 'resort', 'address', 'point', 'airport', 'airportKm', 'transferMin',
  'checkIn', 'checkOut', 'openedYear', 'renovatedYear', 'suitsFor', 'topAmenities', 'beachLine', 'beachType', 'beachM', 'territoryHa',
]

export const TEXT_LOCALES = ['ru', 'uz', 'en'] as const

export const TEXT_PARTS = ['short', 'about'] as const

export const clipText = (value: string, max = LINE_CLIP): string => (value.length > max ? `${value.slice(0, max - 1)}…` : value)

export function hotelsIn(text: string): unknown[] {
  const plain = text.replace(/^﻿/, '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
  const data: unknown = JSON.parse(plain)

  if (Array.isArray(data)) return data
  if (data && typeof data === 'object' && Array.isArray((data as { hotels?: unknown }).hotels)) return (data as { hotels: unknown[] }).hotels
  if (data && typeof data === 'object') return [data]

  throw new Error('not_hotels')
}

const EXAMPLE = {
  hotels: [
    {
      name: 'Example Bay Resort',
      alt_names: ['Example Bay'],
      kind: 'hotel',
      stars: 5,
      country: 'egypt',
      resort: 'Шарм-эль-Шейх',
      address: 'Peace Road, Sharm El Sheikh',
      lat: 27.9158,
      lng: 34.3299,
      airport: 'SSH',
      airport_km: 12,
      transfer_min: 20,
      check_in: '14:00',
      check_out: '12:00',
      opened_year: 2008,
      renovated_year: 2022,
      suits_for: ['families', 'couples'],
      beach_line: '1',
      beach_type: 'sand',
      beach_m: 50,
      territory_ha: 12,
      amenities: { outdoor_pool: 3, aquapark: 8, kids_club: '4-12', spa: true, free_wifi: true, a_la_carte: 2 },
      top_amenities: ['aquapark', 'kids_club', 'spa'],
      texts: {
        ru: { short: 'Одна-две фразы о главном в отеле.', about: 'Подробное описание: территория, номера, питание, пляж, развлечения.' },
        uz: { short: 'Mehmonxona haqida bir-ikki jumla.', about: 'Batafsil tavsif: hudud, xonalar, ovqatlanish, plyaj.' },
        en: { short: 'One or two sentences about the hotel.', about: 'A detailed description: grounds, rooms, food, beach, activities.' },
      },
    },
  ],
}

const COUNT_HINTS: Record<string, string> = {
  outdoor_pool: 'число открытых бассейнов',
  aquapark: 'число водных горок',
  a_la_carte: 'число ресторанов à la carte',
}

export function geminiTemplate(options: IHotelImportOptions): string {
  const counts = options.amenities.filter(item => item.value === 'count').map(item => item.key)
  const texts = options.amenities.filter(item => item.value === 'text').map(item => item.key)
  const countries = options.countries.map(item => item.slug)

  return [
    'Подготовь данные об отеле «НАЗВАНИЕ ОТЕЛЯ» (страна, курорт) для каталога турагентства TripMe.',
    '',
    'Правила:',
    '- Ответ: только JSON по образцу ниже, без пояснений и без markdown.',
    '- Только проверенные факты: официальный сайт отеля и крупные сайты бронирования. Если факт не нашёл, не добавляй поле.',
    '- Фото не нужны.',
    '- Не упоминай цены, туроператоров, скидки и рейтинги сайтов.',
    '- Тексты на трёх языках: ru, uz (латиница: oʻ и gʻ через ʻ U+02BB, знак тутук через ’, например maʼlumot; «hisob», не «akkaunt»; «sayyohlar», не «sayohatchilar»), en. short: одна-две фразы, до 160 знаков. about: 3–5 абзацев, до 3000 знаков.',
    '- Несколько отелей: несколько объектов в массиве hotels.',
    '',
    'Поля:',
    '- name: официальное название латиницей',
    '- alt_names: другие написания названия',
    '- kind: hotel, boutique, apart или villa',
    '- stars: число от 1 до 5',
    `- country: одно из ${countries.join(', ')}`,
    '- resort: курорт по-русски, как его пишут туроператоры (Шарм-эль-Шейх, Хургада, Белек)',
    '- address: адрес',
    '- lat, lng: координаты числами',
    '- airport: код ближайшего аэропорта (IATA)',
    '- airport_km: до аэропорта, км; transfer_min: трансфер, минут',
    '- check_in, check_out: время в формате ЧЧ:ММ',
    '- opened_year, renovated_year: годы',
    '- suits_for: список из families, couples, adults_only, youth, quiet, business',
    '- beach_line: "1", "2", "3" или "none"; beach_type: sand, pebble, sand_pebble, platform или pontoon',
    '- beach_m: до пляжа, метров; territory_ha: территория, гектаров',
    `- amenities: объект с ключами ${options.amenities.map(item => item.key).join(', ')}.`,
    `  Числа: ${counts.map(key => COUNT_HINTS[key] ? `${key} — ${COUNT_HINTS[key]}` : key).join(', ')}. Для ${texts.join(', ')}: возраст, например "4-12". Для остальных: true. Чего нет, не указывай.`,
    '- top_amenities: до 6 ключей из amenities, самое заметное в отеле',
    '',
    'Образец:',
    JSON.stringify(EXAMPLE, null, 2),
  ].join('\n')
}
