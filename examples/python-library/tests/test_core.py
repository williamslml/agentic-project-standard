from slugkit import slugify


def test_quita_acentos():
    assert slugify("Canción de Año") == "cancion-de-ano"
