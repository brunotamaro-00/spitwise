"""El prompt le tiene que llegar armado al modelo.

No valida cómo interpreta el LLM (eso solo se ve con el modelo real): valida
que las paradas y las reglas de split lleguen al texto, que es lo que faltaba
cuando el bot no reconoció "Highlands" y leyó "solo Katia" como "pagó Katia".
"""
from datetime import date

from app.llm.client import _render_system, _render_user

CATS = ["Comida", "Otros"]
USERS = ["bruno", "katia"]
TODAY = date(2026, 9, 6)
CITIES = ["París", "Portugal", "Highlands", "Estrasburgo"]


def _user_prompt(text="10 usd highlands en coca cola", cities=CITIES, sender="bruno"):
    return _render_user(text, TODAY, CATS, USERS, sender, None, cities)


def test_las_paradas_van_en_el_prompt():
    """Sin esto el LLM solo reconoce ciudades por cultura general: 'Highlands' no
    es una ciudad y lo mandaba a la descripción."""
    p = _user_prompt()
    assert "Highlands" in p
    assert "Portugal" in p and "Estrasburgo" in p


def test_sin_paradas_no_se_rompe_el_prompt():
    """Snapshot vacío (Andiamo caído en el arranque): el bloque desaparece."""
    p = _user_prompt(cities=[])
    assert "Paradas del itinerario" not in p
    assert "Mensaje: " in p  # el resto sigue intacto


def test_la_regla_de_split_nombra_a_los_dos_usuarios():
    """'solo katia'/'solo bruno' tienen que estar por nombre: los ejemplos
    genéricos ('solo de ella') no matcheaban un nombre pelado."""
    s = _render_system(USERS, "bruno")
    assert "solo katia" in s.lower()
    assert "solo bruno" in s.lower()


def test_el_prompt_aclara_que_solo_nombre_no_es_quien_pago():
    """El bug real: 'solo Katia' se leyó como paid_by=katia y encima invirtió
    el split, dejando a Bruno debiendo la plata."""
    s = _render_system(USERS, "bruno").lower()
    assert "de quién es el gasto" in s or "de quién es" in s
    assert "no significa que pagó katia" in s
    # paid_by tiene que quedar explícitamente en null ante 'solo <nombre>'.
    assert "no dice quién pagó" in s


def test_el_reparto_lo_calcula_el_server_no_el_llm():
    """El LLM solo dice DE QUIÉN es el gasto (only_user); la aritmética relativa
    al pagador (payer_only/other_only) es del server (parser.split_for)."""
    s = _render_system(USERS, "bruno").lower()
    assert "only_user" in s
    assert "calcula el sistema" in s
    assert "payer_only" not in s and "other_only" not in s


def test_ciudad_desconocida_no_se_mapea_a_una_parada():
    """'Sintra' no está en el catálogo: tiene que volver tal cual, nunca
    reemplazada por una parada 'parecida' (bug real: Sintra → otra parada)."""
    s = _render_system(USERS, "bruno").lower()
    assert "tal cual" in s
    assert "parecida" in s


def test_settlement_acotado_y_con_direccion():
    s = _render_system(USERS, "bruno").lower()
    assert "entre las dos personas" in s
    assert "me cobraron" in s  # pagar a un tercero es expense
    assert "entregó la plata" in s  # dirección del settlement


def test_trip_question_definido_y_deslindado_de_plata():
    """El intent de guías tiene que llegar al prompt con su regla de borde:
    plata → 'question' aunque nombre una ciudad."""
    s = _render_system(USERS, "bruno")
    assert "'trip_question'" in s
    assert "CONTENIDO del viaje" in s
    assert "es 'question' aunque nombre una ciudad" in s
