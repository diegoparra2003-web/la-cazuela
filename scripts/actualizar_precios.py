#!/usr/bin/env python3
"""Descarga los precios públicos de D1 (páginas de categoría permitidas por su robots.txt).

Hace una pausa de 1,5 s entre páginas. Si el resultado parece incompleto no toca el archivo
anterior, para que la app nunca se quede sin precios.
"""
import datetime, gzip, json, pathlib, re, sys, time, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor

BASE = "https://www.d1.com.co"
CATEGORIAS = ["frutas-y-verduras", "despensa", "pollo-carne-y-pescado", "lacteos-y-huevos",
              "panaderia-y-reposteria", "carnes-frias-y-delikatessen"]
SALIDA = pathlib.Path(__file__).resolve().parent.parent / "data" / "d1.json"
PAUSA = 1.5
POR_PAGINA = 16
MINIMO = 200
REPASOS = 2
DIAS_VIGENCIA = 60


def bajar(url):
    pedido = urllib.request.Request(url, headers={"Accept-Encoding": "gzip",
        "User-Agent": "Mozilla/5.0 (compatible; planificador-personal/1.0)"})
    for intento in range(3):
        try:
            with urllib.request.urlopen(pedido, timeout=40) as r:
                datos = r.read()
                if datos[:2] == b"\x1f\x8b":  # D1 responde siempre en gzip
                    datos = gzip.decompress(datos)
                return datos.decode("utf-8", "ignore")
        except urllib.error.HTTPError as e:
            if e.code in (401, 403, 404, 429):
                raise
        except (urllib.error.URLError, TimeoutError):
            pass
        time.sleep(5 * (intento + 1))
    raise RuntimeError(f"No respondió: {url}")


def productos(html):
    for bloque in re.findall(r"<script[^>]*ld\+json[^>]*>(.*?)</script>", html, re.S):
        try:
            dato = json.loads(bloque)
        except ValueError:
            continue
        for d in dato if isinstance(dato, list) else [dato]:
            if d.get("@type") != "ItemList":
                continue
            for e in d.get("itemListElement", []):
                p = e.get("item", e)
                o = p.get("offers") or {}
                precio = o.get("lowPrice") or o.get("price")
                ruta = (p.get("@id") or p.get("url") or o.get("url") or "").replace(BASE, "")
                if not precio or not ruta:
                    continue
                ofertas = o.get("offers") or [o]
                yield ruta, {"nombre": " ".join(p["name"].split()), "precio": round(precio),
                             "disponible": any("InStock" in str(x.get("availability")) for x in ofertas)}


def leer_pagina(cat, pagina):
    """Una página sin productos se reintenta antes de darla por vacía."""
    for intento in range(3):
        html = bajar(f"{BASE}/{cat}?page={pagina}")
        time.sleep(PAUSA)
        lista = dict(productos(html))
        if lista:
            total = re.search(r'"recordsFiltered":(\d+)', html)
            return lista, int(total.group(1)) if total else None
        time.sleep(2 * intento)
    return {}, None


def leer_categoria(cat):
    """D1 reordena productos entre páginas y a veces entrega una vacía: si faltan, se repasa la categoría."""
    encontrados, total = una_pasada(cat)
    for _ in range(REPASOS if total and total <= 150 else 0):
        if len(encontrados) >= total:
            break
        encontrados = {**encontrados, **una_pasada(cat)[0]}
    print(f"{cat}: {len(encontrados)} de {total}", flush=True)
    return encontrados


def conservar(nuevos, anteriores, hoy):
    """Lo que no apareció hoy mantiene su último precio hasta por DIAS_VIGENCIA días."""
    limite = (datetime.date.fromisoformat(hoy) - datetime.timedelta(days=DIAS_VIGENCIA)).isoformat()
    viejos = {k: v for k, v in anteriores["productos"].items() if k not in nuevos}
    viejos = {k: {**v, "visto": v.get("visto", anteriores["fecha"])} for k, v in viejos.items()}
    return {**{k: v for k, v in viejos.items() if v["visto"] >= limite}, **nuevos}


def una_pasada(cat):
    encontrados, total, pagina, vacias = {}, None, 1, 0
    while pagina < 60 and vacias < 2:
        lista, t = leer_pagina(cat, pagina)
        total = t or total
        vacias = 0 if lista else vacias + 1
        encontrados.update({k: {**v, "categoria": cat} for k, v in lista.items()})
        if total and pagina * POR_PAGINA >= total:
            break
        pagina += 1
    return encontrados, total


def main():
    try:
        with ThreadPoolExecutor(max_workers=3) as grupo:
            partes = list(grupo.map(leer_categoria, CATEGORIAS))
    except (urllib.error.HTTPError, RuntimeError) as e:
        sys.exit(f"D1 no permitió la lectura ({e}); se conservan los precios anteriores.")
    todo = {k: v for parte in partes for k, v in parte.items()}
    if len(todo) < MINIMO:
        sys.exit(f"Solo {len(todo)} productos; se conservan los precios anteriores.")
    hoy = datetime.date.today().isoformat()
    if SALIDA.exists():
        todo = conservar(todo, json.loads(SALIDA.read_text("utf-8")), hoy)
    SALIDA.write_text(json.dumps({"fecha": hoy, "productos": dict(sorted(todo.items()))},
                                 ensure_ascii=False, indent=0), "utf-8")
    print("Total", len(todo))


if __name__ == "__main__":
    main()
