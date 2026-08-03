export const getPagination = (query, defaults = { page: 1, limit: 12, maxLimit: 50 }) => {
  const page = Math.max(1, parseInt(query.page, 10) || defaults.page);
  const limit = Math.min(
    defaults.maxLimit,
    Math.max(1, parseInt(query.limit, 10) || defaults.limit)
  );
  return { page, limit, skip: (page - 1) * limit };
};

export const paginateResult = (items, total, page, limit) => ({
  data: items,
  pagination: {
    page,
    limit,
    total,
    pages: total === 0 ? 0 : Math.ceil(total / limit),
  },
});
