# Глава 4: Типизация и валидация данных

Python динамически типизирован, но в современном продакшене и на собеседованиях часто ожидают, что вы:

- понимаете, как работают type hints;
- умеете объяснить разницу между статической проверкой и runtime;
- знаете основные инструменты (mypy/pyright) и типовые конструкции.

## 1) Что такое type hints

Аннотации типов - это **метаданные**.

- интерпретатор CPython их почти не использует;
- их используют IDE, линтеры и type-checker'ы.

```python
def greet(name: str) -> str:
    return f"Hello, {name}"
```

Аннотации доступны через `__annotations__`:

```python
print(greet.__annotations__)
```

## 2) Базовые типы и современный синтаксис

Python 3.9+ позволяет писать generics прямо на встроенных типах:

```python
def head(items: list[int]) -> int:
    return items[0]
```

### Union/Optional

В Python 3.10+ есть удобный синтаксис `|`:

```python
def parse_int(s: str) -> int | None:
    try:
        return int(s)
    except ValueError:
        return None
```

`int | None` == `Optional[int]`.

## 3) `Any` vs `object`

- `Any` означает: "type checker, не мешай".
- `object` означает: "это какой-то объект, но я не знаю какой".

```python
from typing import Any

def f(x: Any):
    x.whatever(123)  # type checker промолчит

def g(x: object):
    # x.whatever(123)  # type checker справедливо ругнется
    if isinstance(x, str):
        print(x.upper())
```

**На собеседовании:** `Any` опасен (скрывает ошибки), `object` безопаснее.

## 4) Коллекции: когда `list`, а когда `Sequence`

Типовые ответы на вопросы про ковариантность:

- `list` - изменяемый, поэтому инвариантный.
- `Sequence` (из `collections.abc`) - "только чтение" интерфейс, часто удобнее в API.

```python
from collections.abc import Sequence

def total(values: Sequence[int]) -> int:
    return sum(values)
```

## 5) Protocol (структурная типизация)

"Duck typing" в статике.

```python
from typing import Protocol

class SupportsClose(Protocol):
    def close(self) -> None: ...

def safe_close(obj: SupportsClose) -> None:
    obj.close()
```

Подойдет любой объект с методом `close()`, даже без наследования.

## 6) Generics: `TypeVar`

```python
from typing import TypeVar

T = TypeVar("T")

def first(items: list[T]) -> T:
    return items[0]
```

Можно ограничивать `TypeVar`:

```python
U = TypeVar("U", bound=str)

def shout(x: U) -> U:
    return x.upper()  # type checker знает, что это str
```

## 7) Типизация декораторов (частый pain)

Минимально важно знать:

- если декоратор возвращает функцию, типизация легко ломается;
- для продакшена используют `ParamSpec` (Python 3.10+).

```python
from typing import Callable, ParamSpec, TypeVar
from functools import wraps

P = ParamSpec("P")
R = TypeVar("R")

def log_calls(fn: Callable[P, R]) -> Callable[P, R]:
    @wraps(fn)
    def wrapper(*args: P.args, **kwargs: P.kwargs) -> R:
        print("call", fn.__name__)
        return fn(*args, **kwargs)
    return wrapper
```

## 8) Сужение типов (type narrowing)

Type checker умеет сужать тип через `isinstance`:

```python
def norm(x: int | str) -> int:
    if isinstance(x, int):
        return x
    return int(x)
```

Иногда помогают:

- `assert x is not None`
- `typing.cast(...)` (использовать аккуратно)

## 9) Runtime-валидация: почему аннотаций недостаточно

Аннотации не защищают от такого:

```python
def add(a: int, b: int) -> int:
    return a + b

print(add("1", "2"))  # в рантайме это строка + строка
```

В рантайме вы делаете одно из:

- ручные проверки (`isinstance`, проверки формата);
- использование валидаторов (в индустрии часто встречается Pydantic).

На интервью достаточно сказать:

"type hints - для инструментов; в рантайме нужен отдельный слой валидации".

## 10) Как выглядят проверки в реальном проекте

Минимальный набор команд (идея, не догма):

```bash
ruff check .
ruff format .
mypy .
pytest
```

## Контрольные вопросы (устный recall)

1) Проверяет ли Python типы в рантайме?

- Нет. Это метаданные.

2) `Any` vs `object`?

- `Any` отключает типизацию.
- `object` требует доказать тип перед использованием.

3) Зачем `Protocol`?

- Для структурной типизации: "мне важно поведение, а не наследование".

## Практика в классе (без ДЗ)
1) Типизируй функцию:

```python
def get_env(name, default=None):
    ...
```

Так, чтобы было понятно: если `default` не передан, возвращается `str | None`, а если передан `str`, то возвращается `str`.

2) Напиши типизированный декоратор `retry(n: int)`, который не ломает сигнатуру функции (используй `ParamSpec`).

## Формат интенсива (без домашки)

### Фокус главы

- Эта глава отрабатывается в режиме: type hints, Protocol/Generics и runtime-валидация.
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