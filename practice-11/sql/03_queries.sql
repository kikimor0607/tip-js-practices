-- Запросы Q1–Q7 из раздела 7 методички и запрос для КР4. Данные не изменяются.

-- Q1: все задачи с названием категории, порядок по id задачи.
SELECT t.id, t.title, t.completed, t.priority, c.name AS category_name
FROM public.tasks AS t
JOIN public.categories AS c ON c.id = t.category_id
ORDER BY t.id;

-- Q2: невыполненные задачи высокого приоритета в категории 2 (ожидается id 4, 34).
SELECT id, title, priority, category_id
FROM public.tasks
WHERE completed = false AND priority = 'high' AND category_id = 2
ORDER BY id;

-- Q3: название содержит «ПРОВЕР» без учёта регистра (ожидается id 7, 16).
SELECT id, title
FROM public.tasks
WHERE title ILIKE '%ПРОВЕР%'
ORDER BY id;

-- Q4: число задач в каждой категории, включая пустые (LEFT JOIN и count(t.id)).
SELECT c.id, c.name, count(t.id) AS task_count
FROM public.categories AS c
LEFT JOIN public.tasks AS t ON t.category_id = c.id
GROUP BY c.id, c.name
ORDER BY c.id;

-- Q5: число выполненных и невыполненных задач по категориям.
SELECT c.id, c.name,
  count(t.id) FILTER (WHERE t.completed) AS done_count,
  count(t.id) FILTER (WHERE NOT t.completed) AS active_count
FROM public.categories AS c
LEFT JOIN public.tasks AS t ON t.category_id = c.id
GROUP BY c.id, c.name
ORDER BY c.id;

-- Q6: категории, у которых не менее 4 задач (HAVING).
SELECT c.id, c.name, count(t.id) AS task_count
FROM public.categories AS c
JOIN public.tasks AS t ON t.category_id = c.id
GROUP BY c.id, c.name
HAVING count(t.id) >= 4
ORDER BY c.id;

-- Q7: задача id 4 с именами полей API; category_id выводится как "categoryId".
SELECT id, title, completed, priority, category_id AS "categoryId"
FROM public.tasks
WHERE id = 4
ORDER BY id;

-- КР4: невыполненные задачи с приоритетом high, отсортированные по дате создания.
-- id добавлен вторым ключом: у строк seed одинаковое created_at, порядок должен быть устойчивым.
SELECT id, title, priority, category_id, created_at
FROM public.tasks
WHERE completed = false AND priority = 'high'
ORDER BY created_at, id;
