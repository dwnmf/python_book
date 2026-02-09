# Глава 2: Функции и функциональное программирование

Эта глава про то, как писать код, который легко читать, проверять и расширять.
Если совсем просто: функция помогает превратить "хаос из строк" в понятные шаги.

## 1. Что такое функция простыми словами

Представьте кофемашину:
- на вход подаете зерна и воду;
- внутри происходит работа;
- на выходе получаете кофе.

Функция работает так же:
1. Получает входные данные (аргументы).
2. Делает действия.
3. Возвращает результат.

```python
def greet(name):
    return f"Привет, {name}!"

print(greet("Маша"))  # Привет, Маша!
```

Ключевая идея: функция - это маленький законченный шаг программы.

## 2. Параметры и аргументы (без путаницы)

Люди часто путают два слова:
- параметр - имя внутри определения функции;
- аргумент - реальное значение при вызове.

```python
def power(base, exp=2):  # base и exp - параметры
    return base ** exp

power(5)     # 5 - аргумент
power(5, 3)  # 5 и 3 - аргументы
```

`exp=2` - значение по умолчанию. Если второй аргумент не передали, берется `2`.

## 3. `return` и `print`: почему это не одно и то же

`print` просто показывает текст на экране.
`return` отдает значение наружу, чтобы с ним можно было работать дальше.

```python
def wrong_sum(a, b):
    print(a + b)

def right_sum(a, b):
    return a + b

x = wrong_sum(2, 3)
y = right_sum(2, 3)

print(x)  # None
print(y)  # 5
```

Если не написать `return`, функция вернет `None`.

## 4. Как передавать аргументы

### Позиционно и по имени

```python
def connect(host, port, timeout):
    return f"{host}:{port}, timeout={timeout}"

print(connect("localhost", 5432, 5))                      # позиционно
print(connect(host="localhost", port=5432, timeout=5))    # по именам
print(connect("localhost", port=5432, timeout=5))         # смешанный вариант
```

Удобное правило:
1. Сначала можно передавать позиционные.
2. Потом именованные.
3. После именованных снова позиционные уже нельзя.

### Когда аргументов неизвестно заранее: `*args`, `**kwargs`

```python
def show(*args, **kwargs):
    print("args:", args)      # tuple
    print("kwargs:", kwargs)  # dict

show(10, 20, user="bob", active=True)
```

- `*args` собирает лишние позиционные аргументы.
- `**kwargs` собирает именованные аргументы.

Это особенно полезно в декораторах и обертках.

### Ограничение способа вызова (`/` и `*`)

```python
def api_method(user_id, /, action, *, dry_run=False):
    return user_id, action, dry_run

api_method(10, "delete", dry_run=True)  # OK
# api_method(user_id=10, action="delete", dry_run=True)  # ошибка
```

- слева от `/` - только позиционно;
- справа от `*` - только по имени.

## 5. Самая частая ошибка новичков: изменяемый аргумент по умолчанию

Проблемный код:

```python
def add_item(item, bucket=[]):
    bucket.append(item)
    return bucket

print(add_item(1))  # [1]
print(add_item(2))  # [1, 2]  <-- неожиданно
```

Почему так: список `[]` создается один раз при определении функции и потом переиспользуется.

Правильный вариант:

```python
def add_item(item, bucket=None):
    if bucket is None:
        bucket = []
    bucket.append(item)
    return bucket
```

Запомните этот шаблон. Он встречается постоянно.

## 6. Области видимости: где Python ищет переменную

Когда Python видит имя, он ищет его по порядку LEGB:
1. `L`ocal - внутри текущей функции.
2. `E`nclosing - во внешней функции.
3. `G`lobal - на уровне файла.
4. `B`uilt-in - встроенные имена (`len`, `print` и т.д.).

```python
x = "global"

def outer():
    x = "outer"

    def inner():
        x = "inner"
        print(x)  # inner

    inner()
    print(x)      # outer

outer()
print(x)          # global
```

### `global` и `nonlocal`

```python
counter = 0

def inc_global():
    global counter
    counter += 1

def make_counter():
    value = 0

    def inc():
        nonlocal value
        value += 1
        return value

    return inc
```

- `global` меняет переменную на уровне модуля;
- `nonlocal` меняет переменную внешней функции.

## 7. Замыкания (closures): функция, которая "помнит"

```python
def make_multiplier(k):
    def multiply(x):
        return x * k
    return multiply

times3 = make_multiplier(3)
times5 = make_multiplier(5)

print(times3(10))  # 30
print(times5(10))  # 50
```

`times3` помнит, что `k=3`, даже после завершения `make_multiplier`.

Это и есть замыкание.

### Late binding: еще одна частая ловушка

```python
funcs = [lambda: i for i in range(3)]
print([f() for f in funcs])  # [2, 2, 2]
```

Исправление:

```python
funcs = [lambda i=i: i for i in range(3)]
print([f() for f in funcs])  # [0, 1, 2]
```

## 8. Функции - обычные объекты

Функцию можно:
1. Присвоить переменной.
2. Передать в другую функцию.
3. Вернуть из функции.

```python
def shout(text):
    return text.upper()

def process(fn, value):
    return fn(value)

handler = shout
print(process(handler, "hello"))  # HELLO
```

На этом строятся декораторы, callback-и и функциональный стиль.

## 9. Итераторы и генераторы на пальцах

Идея генератора: не хранить все значения сразу в памяти, а выдавать по одному.

```python
def count_up_to(n):
    i = 1
    while i <= n:
        yield i
        i += 1

for value in count_up_to(3):
    print(value)
```

`yield`:
1. Отдает текущее значение.
2. Ставит функцию "на паузу".
3. При следующем шаге продолжает с того же места.

### `yield from`

```python
def chain():
    yield from [1, 2]
    yield from "AB"

print(list(chain()))  # [1, 2, 'A', 'B']
```

Это просто способ "переадресовать" выдачу значений другому источнику.

## 10. Comprehensions и генераторные выражения

```python
squares = [x * x for x in range(6)]                      # список
even_square_map = {x: x * x for x in range(6) if x % 2 == 0}  # словарь
letters = {ch for ch in "banana"}                        # множество
lazy_squares = (x * x for x in range(1_000_000))         # генератор
```

Если выражение стало слишком сложным, лучше написать обычный `for`.
Читаемость важнее "красивой одной строки".

## 11. Декораторы: как это работает по-человечески

Декоратор - это функция, которая добавляет поведение другой функции.
Например, логирование, замер времени, проверка прав.

Сначала без `@`:

```python
def logger(func):
    def wrapper(*args, **kwargs):
        print(f"[LOG] calling {func.__name__}")
        return func(*args, **kwargs)
    return wrapper

def add(a, b):
    return a + b

add = logger(add)
print(add(2, 3))
```

Теперь короткая форма:

```python
from functools import wraps

def logger(func):
    @wraps(func)
    def wrapper(*args, **kwargs):
        print(f"[LOG] calling {func.__name__}")
        return func(*args, **kwargs)
    return wrapper

@logger
def add(a, b):
    """Складывает два числа."""
    return a + b
```

`@wraps` нужен, чтобы сохранить имя и документацию исходной функции.

### Декоратор с параметром

```python
from functools import wraps

def repeat(n):
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            result = None
            for _ in range(n):
                result = func(*args, **kwargs)
            return result
        return wrapper
    return decorator

@repeat(3)
def say_hi():
    print("hi")
```

## 12. Функциональные инструменты из стандартной библиотеки

### `map`, `filter`, `reduce`

```python
from functools import reduce

nums = [1, 2, 3, 4, 5]
squares = list(map(lambda x: x * x, nums))
evens = list(filter(lambda x: x % 2 == 0, nums))
total = reduce(lambda a, b: a + b, nums)
```

На практике Python-код часто проще читать через comprehensions:

```python
squares = [x * x for x in nums]
evens = [x for x in nums if x % 2 == 0]
```

### `partial`

```python
from functools import partial

def power(base, exp):
    return base ** exp

square = partial(power, exp=2)
cube = partial(power, exp=3)
```

### `lru_cache`

```python
from functools import lru_cache

@lru_cache(maxsize=None)
def fib(n):
    if n < 2:
        return n
    return fib(n - 1) + fib(n - 2)
```

Если функция вызывается с теми же аргументами много раз, кеш сильно ускоряет код.

## 13. Типичные ошибки, которые стоит сразу убрать

1. Печатать результат (`print`) вместо возврата (`return`).
2. Использовать `[]`/`{}` как аргумент по умолчанию.
3. Слишком сложные однострочники ради "красоты".
4. Не выносить повторяющийся код в функции.
5. Чрезмерно использовать `global`.

## Контрольные вопросы

1. Чем параметр отличается от аргумента?
2. Почему `return` важнее `print` для логики программы?
3. Что означает LEGB?
4. Что такое замыкание?
5. Почему генератор экономит память?
6. Зачем в декораторе нужен `@wraps`?

## Практика в классе (без ДЗ)

1. Напишите `safe_div(a, b)`: верните результат деления или `"division by zero"`.
2. Реализуйте `make_adder(k)`, которая возвращает функцию сложения с `k`.
3. Исправьте:
   ```python
   def create_multipliers():
       return [lambda x: x * i for i in range(5)]
   ```
4. Напишите генератор `even_numbers(n)`.
5. Напишите декоратор `@timer` для замера времени выполнения.

## Формат интенсива (без домашки)

### Фокус главы

- Функции, аргументы, области видимости, замыкания, генераторы и декораторы.
- Практика только в классе: timed drills, разбор ошибок, mini exam.

### Цикл занятия (120 минут)

1. 10 минут: recall-квиз.
2. 15 минут: один концепт без перегруза.
3. 20 минут: live-coding с типичной ошибкой.
4. 25 минут: повтор с нуля по таймеру.
5. 15 минут: устное объяснение механизма.
6. 15 минут: mini exam (код + теория).
7. 20 минут: ремедиация слабых мест.

### Практика в классе

1. Drill A (7-10 минут): простые функции с `return`.
2. Drill B (10-12 минут): исправление mutable default args и late binding.
3. Pressure test (10 минут): собрать мини-пайплайн из `generator` + `decorator`.

### Mini exam и порог

- Порог перехода: минимум 80% и корректное устное объяснение.
- Если порог не достигнут, блок повторяется в тот же день (без ДЗ).
