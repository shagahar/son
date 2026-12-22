import re, unittest
from PIL import Image
from collage import split
from parse import card, clean, lat, money, sales

def post(text, id="x/1", date="2026-12-20T10:00:00+00:00"):
    return {"post": id, "date": date, "views": "1.2K", "text": text, "photos": []}

CAR = "#Cobalt сотилади ❗️\n📅 Йили: 2020\n👣 Пробег: 159,300 км\n💰 9,500$ ками бор\n☎️ {}\n🏠 #Андижон Шахар"

class T(unittest.TestCase):
    def test_sold_price(self):
        c = card(post(CAR.format("Сотилди 7,800$ га")), "auto", 12000)
        self.assertEqual((c["model"], c["year"], c["km"], c["price"], c["got"], c["sold"], c["region"]), ("Cobalt", 2020, 159300, 9500, 7800, True, "Андижан"))
    def test_installment_is_not_a_price(self):
        c = card(post(CAR.format("Сотилди 2,500$ вариантга")), "auto", 12000)
        self.assertTrue(c["sold"]); self.assertIsNone(c["got"])
    def test_down_payment_and_accessory_are_not_a_price(self):
        base = "🚘 {} сотилади\n📆 Йили- 2020\n{}"
        self.assertIsNone(card(post(base.format("Спарк", "💰 2,000/2,500$ пули борга 6/10 ойгача")), "auto", 12000))
        self.assertIsNone(card(post(base.format("Кобалт", "✅ Наворотлари- 500$лик манитор")), "auto", 12000))
        c = card(post(base.format("Нексия 3", "💰 7,350$ Нактга\n💰 2,000$ пули борга вариант бор")), "auto", 12000)
        self.assertEqual((c["model"], c["price"]), ("Nexia 3", 7350))
    def test_live(self):
        c = card(post(CAR.format("Тел: +998901234567")), "auto", 12000)
        self.assertFalse(c["sold"]); self.assertNotIn("1234567", c["text"])
    def test_money(self):
        for s, v in (("narxi: 485$", 485), ("narxi - 8.5 mln som", 708), ("narxi:3mln 500", 292), ("narxi: 899ming", 75), ("narxi: 300 000 som", 25), ("narxi- 1.850$", 1850)):
            self.assertAlmostEqual(money(s, 12000), v, delta=1, msg=s)
    def test_no_contacts_left(self):
        t = clean("Tel 90.000.11.22\nyaxshi 90 0001122 holat\n@nik_name https://t.me/abc\n+998(90)123-45-67 ok")
        self.assertIsNone(re.search(r"\d{3}|@|t\.me", t))
    def test_congrats_post_not_counted_twice(self):
        a = card(post(CAR.format("Сотилди 7,800$ га"), "x/1"), "auto", 12000)
        b = card(post("Кечаги 2020-йил Кобалт сотилди 7,800$ га. Баракасини берсин!", "x/2", "2026-12-21T10:00:00+00:00"), "auto", 12000)
        self.assertEqual(len(sales([a, b])), 1)
    def test_collage(self):
        im = Image.new("RGB", (400, 400), "white")
        for box in ((0, 0, 197, 197), (203, 0, 400, 197), (0, 203, 400, 400)):
            im.paste((40, 60, 80), box)
        self.assertEqual([p.size for p in split(im)], [(197, 197), (197, 197), (400, 197)])
        self.assertEqual(len(split(Image.new("RGB", (400, 400), (40, 60, 80)))), 1)

unittest.main()
