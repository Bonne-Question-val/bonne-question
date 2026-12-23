/* L'adresse bonne-question.pages.dev. Tout est fait par le Worker « bonne-question », relié sous le nom SITE. */
export default { fetch: (req, env) => env.SITE.fetch(req) };
