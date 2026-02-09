# Глава 3: ООП в Python - классы, data model, dataclasses

На собеседованиях по Python ООП часто проверяют не "теорию ООП", а понимание:

- как устроен объект в Python (атрибуты, методы, поиск имен);
- что такое магические методы и какие протоколы они включают;
- как работает наследование, MRO и `super()`;
- зачем нужны `@dataclass`, `__slots__`, `property`, ABC.

## 1) Класс, объект, атрибуты: базовая модель

В Python:

- **класс** - тоже объект;
- **экземпляр** хранит свои данные (обычно в `obj.__dict__`);
- **доступ к атрибуту** - это не просто "взять поле", а алгоритм поиска.

```python
class User:
    role = "user"  # атрибут класса

    def __init__(self, name: str):
        self.name = name  # атрибут экземпляра

u = User("Ada")
print(u.name)      # из u.__dict__
print(u.role)      # нашли в классе User
```

### Как Python ищет атрибут (упрощенно)

`u.attr` примерно означает:

1. вызвать `type(u).__getattribute__(u, "attr")`;
2. внутри:
   - проверить дескрипторы в классе;
   - проверить `u.__dict__`;
   - проверить `User.__dict__` и базовые классы по MRO;
   - если не нашли, вызвать `u.__getattr__("attr")` (если определен);
   - иначе `AttributeError`.

**На собеседовании спрашивают:** разница между `__getattr__` и `__getattribute__`.

- `__getattribute__` вызывается *всегда* при доступе к атрибуту.
- `__getattr__` вызывается *только если атрибут не найден обычным способом*.

```python
class Lazy:
    def __getattr__(self, name: str):
        if name == "token":
            return "generated"
        raise AttributeError(name)

l = Lazy()
print(l.token)  # generated
```

## 2) Метод - это функция + "привязка" к экземпляру

```python
class Greeter:
    def hello(self, name: str) -> str:
        return f"Hello, {name}"  # self передается автоматически

g = Greeter()
print(g.hello("Bob"))

f = Greeter.hello   # функция в классе
print(f(g, "Bob"))  # то же самое, но self передаем руками
```

## 3) `__new__` и `__init__`

- `__new__` создает объект (редко нужен, но его любят спрашивать).
- `__init__` инициализирует уже созданный объект.

```python
class A:
    def __new__(cls, *args, **kwargs):
        obj = super().__new__(cls)
        return obj

    def __init__(self, x: int):
        self.x = x
```

**Где реально нужен `__new__`:**

- при наследовании от неизменяемых типов (`str`, `tuple`);
- при паттернах вроде singleton (но обычно лучше модуль/DI).

## 4) `@staticmethod` vs `@classmethod`

```python
class Parser:
    @staticmethod
    def normalize(s: str) -> str:
        return s.strip().lower()

    @classmethod
    def from_line(cls, line: str):
        return cls(cls.normalize(line))

    def __init__(self, value: str):
        self.value = value
```

- `staticmethod` - обычная функция в неймспейсе класса.
- `classmethod` получает `cls` и подходит для фабрик, альтернативных конструкторов.

## 5) `property` и дескрипторы

`property` - это удобная обертка над *дескриптором*.

```python
class Person:
    def __init__(self, age: int):
        self._age = age

    @property
    def age(self) -> int:
        return self._age

    @age.setter
    def age(self, value: int) -> None:
        if value < 0:
            raise ValueError("age must be >= 0")
        self._age = value
```

**Что такое дескриптор:** объект в атрибуте класса, который реализует `__get__`/`__set__`.
На этом механизме построены `property`, функции-методы и многое другое.

## 6) Наследование, MRO и `super()`

### MRO

MRO (Method Resolution Order) - порядок, в котором Python ищет методы в иерархии классов.

```python
class A:
    def ping(self):
        return "A"

class B(A):
    def ping(self):
        return "B" + super().ping()

class C(A):
    def ping(self):
        return "C" + super().ping()

class D(B, C):
    pass

print(D.mro())
print(D().ping())
```

`super()` не означает "родитель". Он означает: "следующий класс в MRO".

### Типичный вопрос: "ромб" (diamond)

Python решает его через C3-линеаризацию (MRO), если вы используете `super()` корректно.

## 7) Магические методы и протоколы (data model)

Магические методы - это способ подключиться к синтаксису языка.

### Строковое представление

- `__repr__` - для разработчика (диагностика), обычно однозначно.
- `__str__` - для пользователя.

```python
class Point:
    def __init__(self, x: int, y: int):
        self.x = x
        self.y = y

    def __repr__(self) -> str:
        return f"Point(x={self.x}, y={self.y})"

    def __str__(self) -> str:
        return f"({self.x}, {self.y})"
```

### Итерация

Итерация - это протокол `__iter__` + `__next__`.

```python
class Countdown:
    def __init__(self, n: int):
        self.n = n

    def __iter__(self):
        return self

    def __next__(self):
        if self.n <= 0:
            raise StopIteration
        self.n -= 1
        return self.n

print(list(Countdown(3)))  # [2, 1, 0]
```

### Контекстный менеджер

```python
class Timer:
    def __enter__(self):
        import time
        self._start = time.perf_counter()
        return self

    def __exit__(self, exc_type, exc, tb):
        import time
        self.elapsed = time.perf_counter() - self._start
        return False  # False -> исключение не подавляем

with Timer() as t:
    sum(range(100000))
print(t.elapsed)
```

## 8) `@dataclass`: быстро и правильно

`dataclass` сильно сокращает бойлерплейт и делает код читаемее.

```python
from dataclasses import dataclass, field

@dataclass
class User:
    id: int
    name: str
    tags: list[str] = field(default_factory=list)  # важно!
```

**Ловушка:** не пишите `tags: list[str] = []` - это тот же mutable default.

Полезные параметры:

- `frozen=True` - сделать объект неизменяемым (как "value object").
- `slots=True` (Python 3.10+) - экономия памяти.
- `kw_only=True` - сделать поля только keyword-only.

## 9) `__slots__`: когда и зачем

По умолчанию атрибуты экземпляра живут в `__dict__`. Это гибко, но дорого по памяти.
`__slots__` фиксирует набор полей.

```python
class Point:
    __slots__ = ("x", "y")

    def __init__(self, x: int, y: int):
        self.x = x
        self.y = y
```

**На собеседовании:** скажи, что `__slots__` экономит память на множестве объектов, но ограничивает динамические атрибуты.

## 10) ABC (абстрактные базовые классы)

ABC используют для "контрактов".

```python
from abc import ABC, abstractmethod

class Storage(ABC):
    @abstractmethod
    def get(self, key: str) -> str: ...

    @abstractmethod
    def set(self, key: str, value: str) -> None: ...
```

## 11) Метаклассы (кратко)

Метакласс - это "класс для классов". Обычно вам не нужен.
В реальной жизни чаще используют:

- `__init_subclass__` (перехват создания подкласса);
- декораторы классов;
- композицию.

**На собеседовании:** достаточно знать, что базовый метакласс - `type`.

## Контрольные вопросы (устный recall)

1) `__new__` vs `__init__`?

- `__new__` создает объект и возвращает его.
- `__init__` настраивает объект после создания.

2) `classmethod` vs `staticmethod`?

- `classmethod` получает `cls`.
- `staticmethod` ничего не получает автоматически.

3) Что такое MRO и зачем `super()`?

- MRO - порядок поиска методов.
- `super()` вызывает следующий класс по MRO, нужен для корректного множественного наследования.

4) `__getattr__` vs `__getattribute__`?

- `__getattribute__` всегда.
- `__getattr__` только если атрибут не найден.

## Практика в классе (без ДЗ)
1) Напиши класс `Vector2D`, чтобы работало:

```python
v = Vector2D(1, 2)
print(v)           # "(1, 2)"
print(repr(v))     # "Vector2D(x=1, y=2)"
print(v + v)       # "(2, 4)"
```

2) Напиши контекстный менеджер `suppress(ValueError)`, который подавляет только `ValueError`.

Подсказка: в `__exit__` можно вернуть `True`, чтобы подавить исключение.

## Формат интенсива (без домашки)

### Фокус главы

- Эта глава отрабатывается в режиме: классы, dataclass, MRO и композиция.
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