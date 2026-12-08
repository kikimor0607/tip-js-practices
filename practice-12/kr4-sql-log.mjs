// КР4: показать, какой SQL собирает buildListTasksQuery для фильтра { completed: false }.
// Запуск из папки practice-12: node kr4-sql-log.mjs (база данных не нужна).
import { buildListTasksQuery } from './src/query-builders.js';

const filters = { completed: false };
const query = buildListTasksQuery(filters);

console.log('Фильтры:', filters);
console.log('SQL-текст:');
console.log(query.text);
console.log('Параметры:', query.values);
