"""Campus constants. Must stay the same as app/frontend/src/constants.js."""

# PLACEHOLDER names until Tanush confirms the real BMSCE block names.
LOCATIONS = [
    "Main Gate", "Library", "Canteen", "Admin Block", "CSE Block", "Mechanical Block",
    "Hostel", "Sports Ground", "Auditorium", "Parking", "Labs Block", "Back Gate",
]

DESK = "Main Gate security desk"

CATEGORIES = {  # key -> label
    "phone": "Phone", "laptop": "Laptop", "earphones": "Earphones", "bottle": "Water bottle",
    "wallet": "Wallet", "id_card": "ID card", "bag": "Bag", "keys": "Keys",
    "calculator": "Calculator", "charger": "Charger", "umbrella": "Umbrella", "book": "Book",
    "jewellery": "Jewellery", "other": "Other",
}

HIGH_VALUE = {"phone", "laptop", "wallet", "jewellery"}

MAX_ATTEMPTS = 3
FLAG_AFTER_REJECTIONS = 5
