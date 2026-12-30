import pathlib, sys, unittest
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "scripts"))
import actualizar_precios as a


class Conservar(unittest.TestCase):
    antes = {"fecha": "2026-12-30", "productos": {"/a/p": {"precio": 1}, "/b/p": {"precio": 2}, "/c/p": {"precio": 3, "visto": "2026-10-01"}}}

    def test_mantiene_faltantes_y_caduca_viejos(self):
        r = a.conservar({"/a/p": {"precio": 9}}, self.antes, "2027-01-02")
        self.assertEqual(r, {"/a/p": {"precio": 9}, "/b/p": {"precio": 2, "visto": "2026-12-30"}})


unittest.main()
