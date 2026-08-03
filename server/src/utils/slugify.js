export const slugify = (value) =>
  String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s-]+/g, '-')
    .replace(/^-|-$/g, '') || 'item';

export const uniqueSlug = async (model, base, currentId = null) => {
  const baseSlug = slugify(base);
  let slug = baseSlug;
  let counter = 2;
  const filter = currentId ? { _id: { $ne: currentId } } : {};
  while (await model.exists({ slug, ...filter })) {
    slug = `${baseSlug}-${counter}`;
    counter += 1;
  }
  return slug;
};
