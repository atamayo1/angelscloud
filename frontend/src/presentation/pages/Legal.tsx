import type { ReactNode } from 'react'

const CONTACT_SUPPORT = 'soporte@angelscloud.com'
const CONTACT_PRIVACY = 'privacidad@angelscloud.com'
const CONTACT_RIGHTS = 'derechos@angelscloud.com'

function LegalShell({
  title,
  updated,
  children,
}: {
  title: string
  updated: string
  children: ReactNode
}) {
  return (
    <article className="mx-auto max-w-3xl space-y-8">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-2 text-sm text-gray-500">Última actualización: {updated}</p>
      </header>
      {children}
    </article>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-medium text-gray-100">{title}</h2>
      <div className="space-y-2 text-sm leading-relaxed text-gray-400 [&_strong]:text-gray-200 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
        {children}
      </div>
    </section>
  )
}

export function TermsPage() {
  return (
    <LegalShell title="Términos de servicio" updated="13 de diciembre de 2026">
      <Section title="1. Objeto">
        <p>
          AngelsCloud es un estudio musical con herramientas de inteligencia artificial
          y una plataforma para que artistas independientes publiquen y compartan su
          música. Al crear una cuenta o usar el servicio aceptas estos términos.
        </p>
      </Section>
      <Section title="2. Cuentas">
        <ul>
          <li>Eres responsable de la exactitud de tus datos y de custodiar tu contraseña.</li>
          <li>La cuenta es personal e intransferible.</li>
          <li>Debes tener capacidad legal para contratar en tu jurisdicción.</li>
        </ul>
      </Section>
      <Section title="3. Herramientas de IA y créditos">
        <ul>
          <li>El costo en créditos de cada trabajo (masterización, stems, metadata) se muestra antes de ejecutarlo.</li>
          <li>Si un trabajo falla por un error de nuestra plataforma, los créditos se devuelven automáticamente a tu saldo.</li>
          <li>Los créditos son virtuales, no transferibles entre cuentas y no canjeables por dinero.</li>
          <li>Precios y costos pueden cambiar; los cambios no afectan trabajos ya ejecutados.</li>
        </ul>
      </Section>
      <Section title="4. Tu contenido y tus derechos">
        <ul>
          <li><strong>Conservas la titularidad</strong> de la música que subes y de los resultados generados a partir de ella.</li>
          <li>Nos concedes la licencia técnica necesaria para alojar, procesar y reproducir tu contenido con el único fin de prestar el servicio.</li>
          <li>Solo tus pistas marcadas como públicas son visibles para terceros; el resto permanece privado.</li>
          <li>Al subir contenido declaras contar con los derechos y autorizaciones necesarios sobre él.</li>
        </ul>
      </Section>
      <Section title="5. Contenido prohibido">
        <p>
          Queda prohibido subir material sobre el que no tengas derechos, contenido
          ilícito, o usar el servicio para infringir derechos de terceros, automatizar
          spam o interferir con la seguridad de la plataforma. Podemos retirar contenido
          y suspender cuentas que incumplan estas reglas.
        </p>
      </Section>
      <Section title="6. Disponibilidad y responsabilidad">
        <p>
          Trabajamos para mantener el servicio disponible, pero no garantizamos
          funcionamiento ininterrumpido. Las herramientas de IA producen resultados
          estimados: la calidad final de un master o análisis puede variar. En la
          máxima medida permitida por la ley, nuestra responsabilidad se limita al
          importe pagado por el servicio en los últimos 12 meses.
        </p>
      </Section>
      <Section title="7. Ley aplicable y contacto">
        <p>
          Estos términos se rigen por las leyes de Colombia. Si tienes preguntas,
          escríbenos a <strong>{CONTACT_SUPPORT}</strong>.
        </p>
      </Section>
    </LegalShell>
  )
}

export function PrivacyPage() {
  return (
    <LegalShell title="Política de privacidad" updated="14 de diciembre de 2026">
      <Section title="1. Datos que recogemos">
        <ul>
          <li><strong>De tu cuenta:</strong> nombre de usuario, correo electrónico y credenciales (almacenadas con hash).</li>
          <li><strong>De tu contenido:</strong> archivos de audio que subes, metadatos (título, BPM, tonalidad) y resultados generados.</li>
          <li><strong>De tus pagos:</strong> registro de la compra de créditos y su estado. Nunca vemos ni almacenamos los datos de tu tarjeta: los procesa directamente Mercado Pago.</li>
          <li><strong>Técnicos:</strong> registros básicos de uso necesarios para seguridad y operación.</li>
        </ul>
      </Section>
      <Section title="2. Cómo usamos tus datos">
        <ul>
          <li>Prestar el estudio con IA, tu biblioteca y tu página pública de artista.</li>
          <li>Acreditar créditos y procesar pagos.</li>
          <li>Seguridad, prevención de abuso y mejora del servicio.</li>
          <li>Comunicaciones operativas sobre tu cuenta.</li>
        </ul>
        <p>Principio rector: <strong>el artista se queda con su música y su audiencia</strong>. No vendemos datos personales ni cedemos tu catálogo a terceros con fines publicitarios.</p>
      </Section>
      <Section title="3. Encargados de tratamiento">
        <p>
          Usamos proveedores de infraestructura para operar: Cloudflare (almacenamiento
          de archivos), Modal (procesamiento de audio), Heroku y Netlify (alojamiento)
          y Mercado Pago (pagos). Solo acceden a los datos necesarios para su función.
        </p>
        <p>
          Para mostrar y reproducir música externa, el navegador consulta Audius y su red de
          distribución. Reciben la dirección IP y, según la acción, la búsqueda musical,
          el género o el identificador de la canción. Los marcadores de Audius se guardan
          en este navegador. La sesión de AngelsCloud y los archivos privados quedan
          fuera de estas solicitudes.
        </p>
      </Section>
      <Section title="4. Tus derechos">
        <p>
          Conforme a la Ley 1581 de 2012 (Colombia) y normas aplicables, puedes conocer,
          actualizar, rectificar y suprimir tus datos, y revocar autorizaciones. Escríbenos
          a <strong>{CONTACT_PRIVACY}</strong> y responderemos en los plazos legales.
          Por defecto, las pistas no publicadas permanecen privadas.
        </p>
      </Section>
      <Section title="5. Seguridad y retención">
        <p>
          Aplicamos cifrado en tránsito (HTTPS/TLS), controles de acceso por usuario y
          almacenamiento con URLs firmadas. Conservamos los datos mientras tu cuenta
          esté activa; al eliminarla, borramos tus archivos y datos personales, salvo
          registros que debamos conservar por obligación legal.
        </p>
      </Section>
    </LegalShell>
  )
}

export function DmcaPage() {
  return (
    <LegalShell title="Derechos de autor y DMCA" updated="13 de diciembre de 2026">
      <Section title="Nuestra política">
        <p>
          AngelsCloud respeta los derechos de autor y la propiedad intelectual de
          terceros. Atendemos las notificaciones de retiro (take-down) conforme al
          procedimiento de la DMCA de EE. UU. y normas equivalentes, y cerramos las
          cuentas de quienes infringen de forma reiterada.
        </p>
      </Section>
      <Section title="Cómo notificar una infracción">
        <p>
          El titular de derechos (o su representante autorizado) puede enviar su
          notificación a <strong>{CONTACT_RIGHTS}</strong> incluyendo:
        </p>
        <ul>
          <li>Identificación de la obra protegida presuntamente infringida.</li>
          <li>URL exacta del contenido y, si aplica, del perfil o pista que lo aloja.</li>
          <li>Tus datos de contacto (nombre, correo, teléfono y dirección).</li>
          <li>Declaración de buena fe: el uso no está autorizado por el titular, su agente o la ley.</li>
          <li>Declaración de exactitud bajo pena de perjurio y tu firma (física o electrónica).</li>
        </ul>
      </Section>
      <Section title="Qué ocurre después">
        <ul>
          <li>Revisamos la notificación y, si procede, retiramos o inhabilitamos el acceso al contenido cuestionado.</li>
          <li>Notificamos al usuario que publicó el contenido, quien puede presentar una contranotificación si considera que hubo un error o que cuenta con autorización.</li>
          <li>Tras una contranotificación válida, el contenido puede restablecerse en los plazos previstos por la DMCA, salvo que el titular inicie acción legal.</li>
          <li>Las cuentas con infracciones reiteradas serán terminadas.</li>
        </ul>
      </Section>
      <Section title="Si publicas en AngelsCloud">
        <p>
          No subas material sobre el que no tengas derechos o licencia. Eres el único
          responsable del contenido que publicas y de los resultados que generes con
          nuestras herramientas a partir de material de terceros.
        </p>
      </Section>
    </LegalShell>
  )
}
