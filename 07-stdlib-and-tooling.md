# Глава 7: Стандартная библиотека и инструментарий

На интервью часто важнее не "знать все модули", а:

- помнить, что в stdlib уже есть куча готовых решений;
- уметь быстро выбрать нужный модуль;
- понимать базовый набор инструментов вокруг Python-проекта.

Эта глава делится на две части:

1) must-know stdlib (с короткими примерами)
2) tooling: окружения, зависимости, линтеры, типизация, тесты

## 1) Must-know stdlib (шпаргалка с примерами)

### `collections`

```python
from collections import Counter, defaultdict, deque

print(Counter("abracadabra").most_common(2))

d = defaultdict(list)
d["k"].append(1)

q = deque([1, 2])
q.appendleft(0)
```

### `itertools`

```python
from itertools import chain, groupby

print(list(chain([1, 2], [3, 4])))

data = sorted(["a", "b", "b", "a", "a"])
for k, g in groupby(data):
    print(k, list(g))
```

`groupby` группирует только соседние элементы, поэтому часто нужна сортировка.

### `functools`

```python
from functools import lru_cache, partial

@lru_cache(maxsize=None)
def fib(n: int) -> int:
    return n if n < 2 else fib(n-1) + fib(n-2)

int2 = partial(int, base=2)
print(int2("101"))
```

### `pathlib` (вместо `os.path`)

```python
from pathlib import Path

p = Path("data") / "file.txt"
if p.exists():
    print(p.read_text(encoding="utf-8"))
```

### `json`, `csv`

```python
import json

s = json.dumps({"a": 1}, ensure_ascii=False)
print(json.loads(s))
```

### `re` (регулярки)

```python
import re

print(re.sub(r"\d+", "#", "id123"))
```

### `datetime` vs `time`

- `datetime` - даты/время как объекты
- `time.perf_counter()` - хороший таймер для замеров

```python
from datetime import datetime, timedelta

print(datetime.now() + timedelta(days=1))
```

### `logging` (вместо print)

```python
import logging

logging.basicConfig(level=logging.INFO)
log = logging.getLogger(__name__)
log.info("start")
```

### `subprocess`

```python
import subprocess

res = subprocess.run(["python", "--version"], capture_output=True, text=True)
print(res.stdout.strip())
```

### `argparse`

```python
from argparse import ArgumentParser

parser = ArgumentParser()
parser.add_argument("--port", type=int, default=8000)
args = parser.parse_args([])
print(args.port)
```

### Конкурентность: `threading`, `multiprocessing`, `asyncio`, `concurrent.futures`

Смысл:

- `threading` / `ThreadPoolExecutor` - IO-bound
- `multiprocessing` / `ProcessPoolExecutor` - CPU-bound
- `asyncio` - много IO, много ожидания

Подробно - в главе 05.

## 2) Инструментарий проекта (что ждут от кандидата)

### 2.1 Виртуальные окружения

Самый базовый путь - `venv`:

```bash
python -m venv .venv
```

Активировать:

- Linux/macOS: `source .venv/bin/activate`
- Windows: `.venv\Scripts\activate`

**Частая ошибка:** ставить пакеты глобально (не в venv).

### 2.2 Зависимости: pip / requirements.txt

```bash
pip install -r requirements.txt
pip freeze > requirements.txt
```

### 2.3 Poetry (современный вариант)

Если в проекте используется Poetry, на интервью полезно знать:

```bash
poetry add requests
poetry install
poetry run pytest
```

**Идея:** `pyproject.toml` описывает зависимости, `poetry.lock` фиксирует версии.

### 2.4 Форматирование и линтинг

Практичный минимум (часто встречается):

- `ruff` - линтер и форматтер (очень быстрый)
- иногда отдельно `black`/`isort` (исторически)

```bash
ruff check .
ruff format .
ruff check --fix .
```

### 2.5 Статическая типизация: mypy/pyright

На интервью от кандидата обычно ждут понимание:

- что типизация - статическая проверка
- что строгий режим даёт больше пользы

```bash
mypy .
```

### 2.6 Тестирование: pytest

```bash
pytest
pytest -q
pytest -k "test_name"
```

### 2.7 Отладка

```python
breakpoint()  # pdb в Python 3.7+
```

## Контрольные вопросы (устный recall)

1) Чем `pathlib` лучше `os.path`?

- объектный API, меньше ошибок со слешами, удобные методы чтения/записи.

2) Почему `logging`, а не `print`?

- уровни логов, форматирование, хендлеры, выключаемость, структура.

3) Что такое `pyproject.toml`?

- единый конфиг проекта (PEP 518/621), в современных проектах заменяет часть старых файлов.

## Формат интенсива (без домашки)

### Фокус главы

- Эта глава отрабатывается в режиме: stdlib для задач и инженерный tooling.
- Практика только в классе: повторение, timed drills, разбор ошибок, mini exam.

### Цикл занятия (120 минут)

1. 10 минут: recall-квиз по прошлым темам.
2. 15 минут: один концепт без перегруза.
3. 20 минут: live-coding с намеренной ошибкой.
4. 25 минут: повтор с нуля по таймеру.
5. 15 минут: устное объяснение механизма.
6. 15 минут: mini exam (код + теория).
7. 20 минут: ремедиация слабых мест.

### Практика в классе

1. Drill A (7-10 минут): воспроизвести базовый паттерн по теме.
2. Drill B (10-12 минут): починить типичную ошибку из этой главы.
3. Pressure test (10 минут): применить идею в новом контексте.

### Mini exam и порог

- Порог перехода: минимум 80% и корректное устное объяснение.
- Если порог не достигнут, блок повторяется в тот же день (без ДЗ).