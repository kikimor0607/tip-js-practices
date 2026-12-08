import { ApiError } from './errors.js';

export const taskColumns = `
  id,
  title,
  completed,
  priority,
  category_id AS "categoryId"`;

// В LIKE/ILIKE символы %, _ и \ имеют специальный смысл. API ПР10 выполнял
// буквальный поиск подстроки, поэтому перед добавлением % их нужно экранировать.
export function escapeLikePattern(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

// Собирает SELECT по фильтрам. В text попадают только фиксированные фрагменты,
// значения уходят в values, а номер параметра $n берётся из длины values.
export function buildListTasksQuery(filters) {
  const conditions = [];
  const values = [];

  if (filters.completed !== null && filters.completed !== undefined) {
    values.push(filters.completed);
    conditions.push(`completed = $${values.length}`);
  }
  if (filters.priority) {
    values.push(filters.priority);
    conditions.push(`priority = $${values.length}`);
  }
  if (filters.categoryId !== null && filters.categoryId !== undefined) {
    values.push(filters.categoryId);
    conditions.push(`category_id = $${values.length}`);
  }
  if (filters.q) {
    values.push(`%${escapeLikePattern(filters.q)}%`);
    conditions.push(`title ILIKE $${values.length} ESCAPE '\\'`);
  }

  const where = conditions.length > 0 ? `\nWHERE ${conditions.join(' AND ')}` : '';
  return {
    text: `SELECT${taskColumns}\nFROM public.tasks${where}\nORDER BY id`,
    values,
  };
}

// Поля, которые можно менять через PATCH, в фиксированном порядке: JSON-имя → колонка.
const updatableColumns = [
  ['title', 'title'],
  ['completed', 'completed'],
  ['priority', 'priority'],
  ['categoryId', 'category_id'],
];

export function buildUpdateTaskQuery(id, changes) {
  const known = new Set(updatableColumns.map(([field]) => field));
  const unknown = Object.keys(changes).find(field => !known.has(field));
  if (unknown) throw new ApiError(400, 'VALIDATION_ERROR', `Неизвестное поле: ${unknown}.`);

  const assignments = [];
  const values = [];
  for (const [field, column] of updatableColumns) {
    // Object.hasOwn, а не truthy-проверка: иначе completed: false потеряется.
    if (Object.hasOwn(changes, field)) {
      values.push(changes[field]);
      assignments.push(`${column} = $${values.length}`);
    }
  }
  if (assignments.length === 0) throw new ApiError(400, 'VALIDATION_ERROR', 'Нет полей для изменения.');

  values.push(id);
  return {
    text: `UPDATE public.tasks\nSET ${assignments.join(', ')}\nWHERE id = $${values.length}\nRETURNING${taskColumns}`,
    values,
  };
}
