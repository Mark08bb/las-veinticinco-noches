LAS VEINTICINCO NOCHES — edición invernal inspirada en Lovable

Incluye index.html, styles.css y app.js, además de recursos gráficos.

Cambios visuales: azul noche invernal, lapislázuli, oro envejecido, turquesa, tipografías Amiri / Cormorant Garamond / EB Garamond, calendario organizado en los cinco actos y puertas SVG con los mismos trazados de arco que el componente DoorTile de Lovable. Conserva los números arábigos orientales. La nota final del Genio reproduce el texto solicitado.

Funciones conservadas: lectura pública según las políticas RLS de Supabase, apertura de historias, registro de aperturas y taller privado conectado a la función editor-desk (login validado en servidor). No se incluyen claves privadas.

Instalación: descomprime el ZIP y sube el contenido de la carpeta las-veinticinco-noches a la raíz de la rama main del repositorio GitHub, sustituyendo index.html, styles.css y app.js y añadiendo los recursos. Conserva los secretos y la función Supabase actuales.

NOTA IMPORTANTE SOBRE LA IMAGEN: la ilustración binaria original mehmed-efendi.webp de Lovable no ha podido exportarse desde la conexión de proyecto. Por transparencia, se conserva la imagen invernal del Bósforo disponible en la versión GitHub; no es la misma ilustración original.


ACTUALIZACIÓN VISUAL (25/11/2026)
- Puertas restauradas a la silueta CSS clásica de GitHub para evitar conflictos de SVG y pseudo-elementos.
- Se mantienen los números occidentales y los arábigos orientales decorativos.
- Título principal con Cinzel Decorative y acento Cormorant Garamond.
- Fondo azul tinta más oscuro con geometría otomana de baja opacidad.


CORRECCIÓN DE PUERTAS — RESTAURACIÓN DE LAS ORIGINALES
Se han recuperado las puertas CSS originales de la primera versión de GitHub:
- arco redondeado de CSS (sin SVG);
- doble filete interior;
- estrella superior;
- degradado azul/verde original y estado disponible;
- número clásico y símbolo ornamental.
Se conserva debajo la numeración arábiga oriental con Amiri.
La restauración se aplica con selectores específicos sobre el calendario para evitar
que reglas visuales anteriores vuelvan a deformar las puertas.


PUERTAS ILUSTRADAS RESTAURADAS
Esta versión usa la ilustración ornamental de puerta otomana creada anteriormente
(puerta-otomana.webp) como arte real de cada una de las 25 puertas. No se usan
arcos SVG ni la silueta CSS provisional. Los números occidentales, la estrella
ornamental y los números arábigos orientales se superponen sobre el medallón
central de la ilustración.


ÚLTIMA CORRECCIÓN DE LA ILUSTRACIÓN DE LAS PUERTAS
Se ha sustituido la imagen de puerta anterior por el archivo exacto que el usuario
ha adjuntado en la última conversación. La proporción de las tarjetas se ha
ajustado a las dimensiones originales de esa ilustración (1199 × 1312).
Los números principal y arábigo ornamental siguen superpuestos en el medallón.


AJUSTE ESTÉTICO DE LAS PUERTAS
La ilustración se presenta ahora como miniatura independiente con borde fino,
sombra y marco interior. El número y el numeral oriental quedan centrados en
el medallón; la estrella se mantiene discreta. El título de cada día aparece
debajo de la puerta, fuera de la ilustración, para evitar amontonar texto sobre
el relieve y mejorar la lectura en móvil.


NUEVA EDICIÓN MULTICULTURAL Y GENIO
- El número arábigo oriental aparece ahora en el centro de la puerta.
- Debajo figura el número del día y su estado: Abierta / Cerrada.
- El título del relato queda como segunda línea discreta.
- Se han reducido las frases decorativas en árabe y se han repartido breves
  acentos en hindi y persa, coherentes con los espacios culturales del calendario.
- Fondo con estrellas, resplandores lentos y geometría girih muy tenue.
- El retrato del Genio usa la imagen facilitada por el usuario (genio.webp).


REVISIÓN DE PUERTAS Y ACTOS
- La línea bajo cada puerta indica el número del día y su estado: ABIERTA o SELLADA.
- El título del relato aparece debajo de la puerta sólo cuando la historia está disponible.
- Se han retirado las frases descriptivas de los actos para no anticipar ni revelar
  elementos de los relatos.
- Los nombres de los actos permanecen como separadores discretos, con menor tamaño,
  contraste y peso tipográfico.


AJUSTE DE ALINEACIÓN DEL NÚMERO
El número arábigo oriental se ha fijado al centro visual del medallón de la puerta
(52,5 % de la altura de la ilustración), con la imagen a escala 100 % para evitar
recortes que desplacen el hueco respecto al número. La misma posición se conserva
en escritorio y móvil.


NUEVAS FUNCIONES DE LECTURA Y EDICIÓN
- Al abrir un día desde el segundo, aparece un botón plegable con la sinopsis
  del día inmediatamente anterior, siempre que ese día tenga sinopsis guardada.
- El relato se muestra en una columna de lectura más cómoda para textos largos.
- El editor de relatos admite negrita, cursiva, subrayado, títulos, subtítulos,
  citas, listas, alineación y limpieza de formato.
- El contenido enriquecido se guarda en el campo body existente como HTML y
  se filtra al mostrarlo para permitir sólo etiquetas de formato seguras.
- La sinopsis continúa siendo un campo independiente por día.

IMÁGENES
Esta edición conserva el campo de URL. Para adjuntar archivos sin enlaces visibles
la solución recomendada es Supabase Storage: seleccionar un archivo desde el editor,
subirlo a un bucket privado mediante la sesión del editor y guardar sólo su ruta o
URL firmada. No se ha activado aún esa subida porque requiere configurar el bucket,
sus permisos y el flujo de subida autenticado; el campo URL actual sigue funcionando.

ACTUALIZACIÓN: ADJUNTAR IMÁGENES DESDE EL ORDENADOR
- En el escritorio de Mehmed, pulsa «Adjuntar imagen desde el ordenador».
- Selecciona un archivo JPG, PNG, WebP o GIF de hasta 8 MB.
- Se subirá al almacenamiento privado de la aplicación y aparecerá una vista previa.
- Guarda después la historia para vincular la imagen al día correspondiente.
- También puedes pegar directamente una URL en el campo de imagen.
- El almacenamiento se prepara automáticamente en Supabase Storage mediante la función segura editor-desk; la clave de servicio nunca se expone en el navegador.

RECURSO INTERACTIVO — DÍA 3
En el escritorio privado, al seleccionar la puerta 3 aparece el apartado «Recurso interactivo». Elige «Escenario del día 3 · La página olvidada» y guarda los cambios. La actividad se añade al final del relato. El botón «Previsualizar como lectora» muestra el mismo minijuego para probarlo antes de publicar.
La actividad ofrece tres anotaciones y se reinicia cada vez que se abre el relato: no conserva aciertos ni selecciones entre aperturas. El catálogo de minijuegos está preparado para ampliarse desde el escritorio en futuras versiones.

RECURSO INTERACTIVO — ESCENARIO 5 · LA MEDIDA DEL MUNDO
- Se incorpora una experiencia visual breve para el relato «Los hombres que midieron la Tierra».
- La lectora ajusta la altura aparente del Sol con un control deslizante y observa cómo cambia la longitud de la sombra.
- Al comparar las observaciones, aparecen las notas de los dos equipos y la necesidad de revisar las diferencias.
- Incluye una ilustración original de la expedición en la llanura de Sinjar (sin textos incrustados, para mantener legibles los controles en móvil).
- El escenario se puede asignar desde el selector «Recurso interactivo» del escritorio privado a cualquier jornada.
- Clave técnica: day5_sinjar_measurement.
- La función Supabase editor-desk se ha actualizado a la versión 10 para aceptar esta nueva clave; conserva la autenticación y los demás comportamientos existentes.
