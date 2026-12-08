import { buildListTasksQuery, buildUpdateTaskQuery, taskColumns } from './query-builders.js';

const noFilters = { completed: null, priority: null, categoryId: null, q: '' };

// Исходный набор из sql/02_seed.sql: 3 категории и 12 задач (те же, что в ПР10).
const seedCategories = [
  [1, 'Учёба'],
  [2, 'Проект'],
  [3, 'Организация'],
];

const seedTasks = [
  [1, 'Изучить функции', true, 'medium', 1],
  [4, 'Подготовить модель задач', false, 'high', 2],
  [7, 'Проверить методы массивов', false, 'low', 1],
  [10, 'Оформить README', true, 'medium', 3],
  [13, 'Разобрать Promise', false, 'high', 1],
  [16, 'Проверить учебный API', true, 'high', 2],
  [19, 'Описать контракт запросов', false, 'medium', 3],
  [22, 'Подготовить демонстрацию', false, 'low', 2],
  [25, 'Исправить обработку ошибок', true, 'high', 2],
  [28, 'Добавить фильтры API', false, 'medium', 2],
  [31, 'Сверить отчёт', true, 'low', 3],
  [34, 'Провести рефакторинг клиента', false, 'high', 2],
];

// logSql — необязательная функция отладки: получает { text, values } собранного запроса.
export function createPostgresStore(pool, { logSql = null } = {}) {
  if (!pool || typeof pool.query !== 'function') throw new TypeError('Требуется пул PostgreSQL.');

  return {
    async ping() {
      const result = await pool.query('SELECT 1 AS ok');
      return result.rows[0]?.ok === 1;
    },

    async listCategories() {
      const result = await pool.query('SELECT id, name FROM public.categories ORDER BY id');
      return result.rows;
    },

    async listTasks(filters = noFilters) {
      const query = buildListTasksQuery(filters);
      logSql?.(query);
      const result = await pool.query(query);
      return result.rows;
    },

    async getTask(id) {
      const result = await pool.query(
        `SELECT${taskColumns}\nFROM public.tasks\nWHERE id = $1`,
        [id],
      );
      return result.rows[0] ?? null;
    },

    async createTask(value) {
      // completed не передаём: база назначает DEFAULT false, id назначает identity.
      const result = await pool.query(
        `INSERT INTO public.tasks (title, priority, category_id)\nVALUES ($1, $2, $3)\nRETURNING${taskColumns}`,
        [value.title, value.priority, value.categoryId],
      );
      return result.rows[0];
    },

    async updateTask(id, changes) {
      const query = buildUpdateTaskQuery(id, changes);
      logSql?.(query);
      const result = await pool.query(query);
      // Пустой RETURNING: запись удалили между проверкой маршрута и UPDATE.
      return result.rows[0] ?? null;
    },

    async deleteTask(id) {
      const result = await pool.query('DELETE FROM public.tasks WHERE id = $1', [id]);
      return result.rowCount === 1;
    },

    async reset() {
      // Все команды транзакции выполняются на одном client, а не через pool.query.
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        await client.query('DELETE FROM public.tasks');
        await client.query('DELETE FROM public.categories');
        for (const values of seedCategories) {
          await client.query('INSERT INTO public.categories (id, name) VALUES ($1, $2)', values);
        }
        for (const values of seedTasks) {
          await client.query(
            'INSERT INTO public.tasks (id, title, completed, priority, category_id) VALUES ($1, $2, $3, $4, $5)',
            values,
          );
        }
        await client.query(
          "SELECT setval(pg_get_serial_sequence('public.categories', 'id'), (SELECT max(id) FROM public.categories), true)",
        );
        await client.query(
          "SELECT setval(pg_get_serial_sequence('public.tasks', 'id'), (SELECT max(id) FROM public.tasks), true)",
        );
        await client.query('COMMIT');
        return { reset: true, total: seedTasks.length };
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    },
  };
}
