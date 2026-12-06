# Credits and data sources

## Iron values: IFCT 2017

Longvah T, Ananthan R, Bhaskarachary K, Venkaiah K. *Indian Food Composition Tables 2017*. National Institute of Nutrition (ICMR), Hyderabad, 2017. https://nin.res.in/ebooks/IFCT2017.pdf

- We use 33 iron values (Table 5, "Minerals and trace elements", Fe column, mg per 100 g edible portion). Each one is in `../seed.py` (`FOODS`) with its IFCT food code and page, and was checked against the PDF page.
- The PDF itself is not in this repo. Its copyright page says: "The use and dissemination of the data in this book is encouraged. This publication can be reproduced for personal use with full acknowledgment of the source. However, no part of this publication can be stored or reproduced in any electronic format for creating a product without the prior written permission of the National Institute of Nutrition, Hyderabad." This is a non-commercial hackathon prototype. A real product would need NIN's written permission.
- The dish recipes (grams of each raw ingredient per serving) are our own assumptions, not IFCT data.

## Iron target: ICMR-NIN RDA 2020

29 mg/day for adult women: ICMR-NIN, *Nutrient Requirements for Indians 2020, a brief note*, Table 4, p. 6. https://www.nin.res.in/rdabook/brief_note.pdf

## Demo photos (Wikimedia Commons, CC BY-SA 4.0)

All three are licensed [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0). We resized each one to 1024 px on the longest side (JPEG re-encode) and made no other change. The resized copies in this folder are shared under the same licence.

| File | Photo | Author | Source |
|---|---|---|---|
| `lunch_rice.jpg` | A traditional south Indian home cooked meal | ManasaRao | https://commons.wikimedia.org/wiki/File:A_traditional_south_Indian_home_cooked_meal.jpg |
| `breakfast_idli.jpg` | Idli-sambar and coffee at Udupi Upahar, Wilson Garden, Bangalore (2025-09-19) | Contrapunctus-1 | https://commons.wikimedia.org/wiki/File:Idli-sambar_and_coffee_at_Udupi_Upahar,_Wilson_Garden,_Bangalore_(2025-09-19).jpg |
| `ragi_mudde.jpg` | RAGI MUDDE | Vsigamany | https://commons.wikimedia.org/wiki/File:RAGI_MUDDE.JPG |

The licences were read from the Commons API (`extmetadata.LicenseShortName`) on 2026-12-06.

## Synthetic data

The person "Savitha" and her meal history are invented demo data. They are not a real person or patient.
