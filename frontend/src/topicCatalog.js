const basicTasks = [
  {
    task: {
      id: "membership",
      concept: "Принадлежность элемента",
      prompt: "Какое число принадлежит множеству {2, 4, 6}?",
      answerType: "single_choice",
      options: [{ id: "a", label: "3" }, { id: "b", label: "4" }, { id: "c", label: "5" }],
    },
    correctAnswer: "b",
    points: 1,
  },
  {
    task: {
      id: "size",
      concept: "Количество элементов",
      prompt: "Сколько элементов в множестве {2, 4, 6}?",
      answerType: "number",
    },
    correctAnswer: 3,
    points: 1,
  },
  {
    task: {
      id: "duplicates",
      concept: "Повторяющиеся элементы",
      prompt: "Сколько различных элементов записано в {1, 1, 2, 3, 3}?",
      answerType: "number",
    },
    correctAnswer: 3,
    points: 2,
  },
  {
    task: {
      id: "order",
      concept: "Порядок элементов",
      prompt: "Какое множество равно {2, 4, 6}?",
      answerType: "single_choice",
      options: [
        { id: "a", label: "{6, 4, 2}" },
        { id: "b", label: "{2, 4}" },
        { id: "c", label: "{2, 4, 7}" },
      ],
    },
    correctAnswer: "a",
    points: 2,
  },
  {
    task: {
      id: "decimal",
      concept: "Различие элементов",
      prompt: "Какой элемент нужно добавить к множеству {0, 1}, чтобы получить {0; 0,5; 1}?",
      answerType: "number",
      inputHint: "Можно использовать точку или запятую.",
    },
    correctAnswer: 0.5,
    points: 3,
  },
  {
    task: {
      id: "sets-of-sets",
      concept: "Множество как элемент",
      prompt: "Сколько элементов содержит множество {{1, 2}, {3}, 4}?",
      answerType: "number",
    },
    correctAnswer: 3,
    points: 3,
  },
];

function number(id, concept, prompt, correctAnswer, points) {
  return { task: { id, concept, prompt, answerType: "number" }, correctAnswer, points };
}

function choice(id, concept, prompt, labels, correctIndex, points) {
  const options = labels.map((label, index) => ({ id: String(index + 1), label }));
  return {
    task: { id, concept, prompt, answerType: "single_choice", options },
    correctAnswer: options[correctIndex].id,
    points,
  };
}

export const topicCatalog = [
  {
    id: "set-basics",
    title: "Что такое множество, базовые понятия",
    tasks: basicTasks,
  },
  {
    id: "subsets",
    title: "Подмножества и сравнение множеств",
    tasks: [
      choice("subset-yes", "Включение", "Является ли {2, 4} подмножеством {2, 4, 6}?", ["Да", "Нет"], 0, 1),
      choice("subset-missing", "Проверка включения", "Какое из множеств является подмножеством {1, 2, 3}?", ["{2, 4}", "{1, 3}", "{4}"], 1, 1),
      choice("subset-proper", "Собственное подмножество", "Какое из множеств является собственным подмножеством {1, 2, 3}?", ["{1, 2, 3}", "{1, 2}", "{1, 4}"], 1, 2),
      number("subset-two", "Подмножества из одного элемента", "Сколько одноэлементных подмножеств у множества {a, b, c}?", 3, 2),
      choice("subset-equality", "Равенство множеств", "Если A ⊆ B и B ⊆ A, что можно утверждать?", ["A = B", "A и B не пересекаются", "A обязательно пусто"], 0, 3),
      number("subset-count", "Количество подмножеств", "Сколько подмножеств у {a, b}, включая пустое и само множество?", 4, 3),
    ],
  },
  {
    id: "defining-sets",
    title: "Как выбрать объекты для множества, как задать множество",
    tasks: [
      choice("define-even", "Свойство элементов", "Какое число входит в множество чётных положительных чисел меньше 7?", ["3", "4", "8"], 1, 1),
      choice("define-list", "Задание перечислением", "Какое множество состоит из положительных целых чисел меньше 4?", ["{0, 1, 2, 3}", "{1, 2, 3, 4}", "{1, 2, 3}"], 2, 1),
      number("define-count", "Задание условием", "Сколько целых чисел удовлетворяют условию 2 ≤ x < 6?", 4, 2),
      choice("define-bound", "Границы условия", "Какое множество задано условием 0 < x ≤ 3, где x — целое?", ["{1, 2, 3}", "{0, 1, 2, 3}", "{1, 2}"], 0, 2),
      number("define-divisors", "Делимость", "Сколько положительных делителей числа 10 можно перечислить?", 4, 3),
      choice("define-two-rules", "Два условия", "Какое множество состоит из нечётных целых чисел от 2 до 9 включительно?", ["{3, 5, 7}", "{3, 5, 7, 9}", "{2, 4, 6, 8}"], 1, 3),
    ],
  },
  {
    id: "finite-cardinality",
    title: "Мощность конечного множества",
    tasks: [
      number("finite-four", "Мощность множества", "Какова мощность множества {a, b, c, d}?", 4, 1),
      choice("finite-empty", "Пустое множество", "Какова мощность пустого множества?", ["0", "1", "2"], 0, 1),
      number("finite-distinct", "Различные элементы", "Какова мощность множества {2, 2, 4, 4, 6}?", 3, 2),
      choice("finite-same-size", "Сравнение мощностей", "Какое множество имеет ту же мощность, что {1, 2}?", ["{a}", "{a, b}", "{a, b, c}"], 1, 2),
      number("finite-rule", "Мощность множества по условию", "Сколько чётных целых чисел от 0 до 10 включительно?", 6, 3),
      number("finite-nesting", "Вложенные множества", "Какова мощность множества {∅, {a, b}, {a}, a}?", 4, 3),
    ],
  },
];
