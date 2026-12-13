import styles from './SiteFooter.module.scss';

const LINKS = {
  dictionary: 'http://dict.ruslang.ru/freq.php',
  github: 'https://github.com/MKhakimov/keywords',
  linkedin: 'https://www.linkedin.com/in/maksim-khakimov-90452025a/',
} as const;

function ExternalLink({ href, children }: { readonly href: string; readonly children: string }) {
  return (
    <a className={styles.link} href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <p className={styles.about}>
        Генератор числовых кейвордов: сетка строится из настоящих слов, а однозначность решения проверяется
        автоматически.
      </p>
      <p>
        Словарь: О. Н. Ляшевская, С. А. Шаров.{' '}
        <ExternalLink href={LINKS.dictionary}>
          Частотный словарь современного русского языка (на материалах НКРЯ)
        </ExternalLink>
        , 2009. Иллюстрации созданы с помощью ИИ.
      </p>
      <p>Головоломки хранятся только в вашем браузере, на сервер ничего не отправляется.</p>
      <p className={styles.author}>
        © 2026 Maksim Khakimov · <ExternalLink href={LINKS.github}>GitHub</ExternalLink> ·{' '}
        <ExternalLink href={LINKS.linkedin}>LinkedIn</ExternalLink>
      </p>
    </footer>
  );
}
