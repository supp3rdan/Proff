// Regras puras de texto para a interface (sem DOM, sem node:*).

/** "1 aula", "2 aulas", "0 aulas": número + singular ou plural. */
export const contagem = (n, singular, plural = `${singular}s`) => `${n} ${Number(n) === 1 ? singular : plural}`;

/** Só a palavra, concordando com o número: plural(1, 'criada') → "criada". */
export const plural = (n, singular, formaPlural = `${singular}s`) => (Number(n) === 1 ? singular : formaPlural);
