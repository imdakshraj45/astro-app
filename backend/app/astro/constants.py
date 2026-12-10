"""Configuration and constants for the Vedic astrology engine."""
from __future__ import annotations

# Sidereal ayanamsa: Lahiri (Chitrapaksha) is standard for Vedic astrology.
AYANAMSA = "LAHIRI"

# 12 zodiac signs (Rasi)
SIGNS = [
    "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
    "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
]

SIGN_LORDS = [
    "Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury",
    "Venus", "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter",
]

# Planets used in Vedic astrology (Ketu handled as Rahu + 180)
PLANETS = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"]

# 27 Nakshatras and their ruling planets (Vimshottari order)
NAKSHATRAS = [
    "Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra",
    "Punarvasu", "Pushya", "Ashlesha", "Magha", "Purva Phalguni", "Uttara Phalguni",
    "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha",
    "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha",
    "Purva Bhadrapada", "Uttara Bhadrapada", "Revati",
]

# Vimshottari dasha lords in order, with durations (years). Total = 120 years.
VIMSHOTTARI_ORDER = ["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury"]
VIMSHOTTARI_YEARS = {
    "Ketu": 7, "Venus": 20, "Sun": 6, "Moon": 10, "Mars": 7,
    "Rahu": 18, "Jupiter": 16, "Saturn": 19, "Mercury": 17,
}

# Nakshatra lord mapping (each nakshatra ruled by a dasha lord, repeating every 9)
NAKSHATRA_LORDS = [VIMSHOTTARI_ORDER[i % 9] for i in range(27)]

# Divisional chart definitions supported. Key -> (label, description)
DIVISIONAL_CHARTS = {
    "D1": ("Rasi", "Overall / physical self"),
    "D2": ("Hora", "Wealth"),
    "D3": ("Drekkana", "Siblings, courage"),
    "D4": ("Chaturthamsa", "Property, fortune"),
    "D7": ("Saptamsa", "Children, progeny"),
    "D9": ("Navamsa", "Spouse, dharma, overall strength"),
    "D10": ("Dasamsa", "Career, profession"),
    "D12": ("Dwadasamsa", "Parents, ancestry"),
    "D16": ("Shodasamsa", "Vehicles, comforts"),
    "D20": ("Vimsamsa", "Spiritual pursuits"),
    "D24": ("Chaturvimsamsa", "Education, learning"),
    "D27": ("Bhamsa", "Strengths and weaknesses"),
    "D30": ("Trimsamsa", "Misfortunes, evils"),
    "D40": ("Khavedamsa", "Auspicious/inauspicious effects"),
    "D45": ("Akshavedamsa", "General character"),
    "D60": ("Shashtiamsa", "Overall, past karma"),
}

# ---------------------------------------------------------------------------
# Deep-analysis data tables
# ---------------------------------------------------------------------------

# Exaltation sign index (0-11) and the exact degree of deep exaltation.
EXALTATION = {
    "Sun": (0, 10.0),       # Aries 10°
    "Moon": (1, 3.0),       # Taurus 3°
    "Mars": (9, 28.0),      # Capricorn 28°
    "Mercury": (5, 15.0),   # Virgo 15°
    "Jupiter": (3, 5.0),    # Cancer 5°
    "Venus": (11, 27.0),    # Pisces 27°
    "Saturn": (6, 20.0),    # Libra 20°
    "Rahu": (1, 20.0),      # Taurus (commonly used)
    "Ketu": (7, 20.0),      # Scorpio
}

# Debilitation = 180° from exaltation sign.
DEBILITATION = {p: ((s + 6) % 12, d) for p, (s, d) in EXALTATION.items()}

# Moolatrikona sign index and degree range (start, end).
MOOLATRIKONA = {
    "Sun": (4, 0.0, 20.0),      # Leo 0-20
    "Moon": (1, 3.0, 30.0),     # Taurus 3-30
    "Mars": (0, 0.0, 12.0),     # Aries 0-12
    "Mercury": (5, 15.0, 20.0), # Virgo 15-20
    "Jupiter": (8, 0.0, 10.0),  # Sagittarius 0-10
    "Venus": (6, 0.0, 15.0),    # Libra 0-15
    "Saturn": (10, 0.0, 20.0),  # Aquarius 0-20
}

# Own signs for each planet (sign indices).
OWN_SIGNS = {
    "Sun": [4],
    "Moon": [3],
    "Mars": [0, 7],
    "Mercury": [2, 5],
    "Jupiter": [8, 11],
    "Venus": [1, 6],
    "Saturn": [9, 10],
    "Rahu": [10],   # co-lord of Aquarius (traditional)
    "Ketu": [7],    # co-lord of Scorpio (traditional)
}

# Natural (naisargika) planetary friendships.
NATURAL_FRIENDS = {
    "Sun": {"Moon", "Mars", "Jupiter"},
    "Moon": {"Sun", "Mercury"},
    "Mars": {"Sun", "Moon", "Jupiter"},
    "Mercury": {"Sun", "Venus"},
    "Jupiter": {"Sun", "Moon", "Mars"},
    "Venus": {"Mercury", "Saturn"},
    "Saturn": {"Mercury", "Venus"},
    "Rahu": {"Venus", "Saturn", "Mercury"},
    "Ketu": {"Mars", "Venus", "Saturn"},
}
NATURAL_ENEMIES = {
    "Sun": {"Venus", "Saturn"},
    "Moon": set(),
    "Mars": {"Mercury"},
    "Mercury": {"Moon"},
    "Jupiter": {"Mercury", "Venus"},
    "Venus": {"Sun", "Moon"},
    "Saturn": {"Sun", "Moon", "Mars"},
    "Rahu": {"Sun", "Moon", "Mars"},
    "Ketu": {"Sun", "Moon"},
}

# Special aspects (drishti): planet -> list of extra house-distances it fully aspects.
# All planets aspect the 7th. Mars adds 4 & 8; Jupiter adds 5 & 9; Saturn adds 3 & 10.
SPECIAL_ASPECTS = {
    "Mars": [4, 8],
    "Jupiter": [5, 9],
    "Saturn": [3, 10],
    "Rahu": [5, 9],   # some traditions; Jupiter-like
    "Ketu": [5, 9],
}

# Natural benefics / malefics.
NATURAL_BENEFICS = {"Jupiter", "Venus", "Moon", "Mercury"}
NATURAL_MALEFICS = {"Sun", "Mars", "Saturn", "Rahu", "Ketu"}

# Combustion (asta) orbs in degrees from the Sun.
COMBUSTION_ORB = {
    "Moon": 12.0, "Mars": 17.0, "Mercury": 14.0,
    "Jupiter": 11.0, "Venus": 10.0, "Saturn": 15.0,
}

# Karakas (Chara / natural significators).
NATURAL_KARAKAS = {
    "Sun": "Soul, father, authority, vitality",
    "Moon": "Mind, mother, emotions",
    "Mars": "Energy, siblings, courage, land",
    "Mercury": "Intellect, communication, commerce",
    "Jupiter": "Wisdom, children, wealth, guru",
    "Venus": "Love, spouse, luxury, arts",
    "Saturn": "Discipline, longevity, career, sorrow",
    "Rahu": "Ambition, foreign, obsession",
    "Ketu": "Detachment, spirituality, past karma",
}

# House (Bhava) significations.
HOUSE_SIGNIFICATIONS = {
    1: "Self, body, personality, vitality",
    2: "Wealth, family, speech, food",
    3: "Siblings, courage, communication, short travel",
    4: "Home, mother, property, happiness, education",
    5: "Children, intelligence, romance, past merit",
    6: "Enemies, disease, debt, service, obstacles",
    7: "Marriage, partnerships, spouse, trade",
    8: "Longevity, transformation, inheritance, occult",
    9: "Fortune, dharma, father, higher learning, guru",
    10: "Career, status, karma, authority",
    11: "Gains, income, friends, aspirations",
    12: "Loss, expenses, foreign lands, liberation, sleep",
}

# Weekday lords for Panchanga (Monday=0 ... Sunday=6 uses Python weekday()).
WEEKDAY_LORDS = ["Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Sun"]
WEEKDAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]

# 27 Nithya (Panchanga) yogas.
PANCHANGA_YOGAS = [
    "Vishkambha", "Priti", "Ayushman", "Saubhagya", "Shobhana", "Atiganda",
    "Sukarma", "Dhriti", "Shula", "Ganda", "Vriddhi", "Dhruva",
    "Vyaghata", "Harshana", "Vajra", "Siddhi", "Vyatipata", "Variyana",
    "Parigha", "Shiva", "Siddha", "Sadhya", "Shubha", "Shukla",
    "Brahma", "Indra", "Vaidhriti",
]

# 30 Tithi names (1..30) within a lunar month.
TITHI_NAMES = [
    "Shukla Pratipada", "Shukla Dwitiya", "Shukla Tritiya", "Shukla Chaturthi",
    "Shukla Panchami", "Shukla Shashthi", "Shukla Saptami", "Shukla Ashtami",
    "Shukla Navami", "Shukla Dashami", "Shukla Ekadashi", "Shukla Dwadashi",
    "Shukla Trayodashi", "Shukla Chaturdashi", "Purnima",
    "Krishna Pratipada", "Krishna Dwitiya", "Krishna Tritiya", "Krishna Chaturthi",
    "Krishna Panchami", "Krishna Shashthi", "Krishna Saptami", "Krishna Ashtami",
    "Krishna Navami", "Krishna Dashami", "Krishna Ekadashi", "Krishna Dwadashi",
    "Krishna Trayodashi", "Krishna Chaturdashi", "Amavasya",
]

# 11 Karana names in repeating order (7 movable repeat, 4 fixed).
KARANA_MOVABLE = ["Bava", "Balava", "Kaulava", "Taitila", "Gara", "Vanija", "Vishti"]
KARANA_FIXED = ["Shakuni", "Chatushpada", "Naga", "Kimstughna"]

