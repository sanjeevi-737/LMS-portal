const HTML_TAG_RE = /<[^>]*>/g;

const cleanValue = (value) => {
  if (typeof value === 'string') {
    return value
      .replace(HTML_TAG_RE, (tag) => (/<\/?script[\s>]/i.test(tag) ? '' : tag))
      .replace(/javascript:/gi, 'javascript&#58;');
  }
  if (Array.isArray(value)) return value.map(cleanValue);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, val]) => [key, cleanValue(val)])
    );
  }
  return value;
};

export const sanitizeInput = (req, res, next) => {
  if (req.body && typeof req.body === 'object') req.body = cleanValue(req.body);
  if (req.query && typeof req.query === 'object') req.query = cleanValue(req.query);
  next();
};
