# Mega

Calcula en Gladys el coste de sus contratos de electricidad Mega variables y dinámicos (Bélgica).

## Instalación

En Gladys, abra **Integraciones** y la tienda de integraciones externas, busque **Mega** y haga clic en **Instalar**. Espere a que arranque el contenedor.

## Configuración

Abra la pestaña **Configuración**.

- **Token de seguridad ENTSO-E** (solo contratos dinámicos): cree una cuenta gratuita en la [plataforma de transparencia ENTSO-E](https://transparency.entsoe.eu/) y solicite un token. Sirve para leer el precio day-ahead belga de la electricidad.
- **Intervalo de actualización**: frecuencia de consulta de los precios (mínimo 15 minutos, 60 por defecto).

El botón **Actualizar los precios spot** los obtiene de inmediato.

## Uso

En el asistente de contratos de energía de Gladys, elija una plantilla Mega:

- **Mega variable**: introduzca el precio de la energía del mes (€/kWh) y su IVA. Actualice el contrato cuando Mega cambie su tarifa mensual.
- **Mega dinámico**: el precio sigue al precio spot: `coeficiente × precio spot + margen` (€/kWh), más IVA. Introduzca el coeficiente y el margen de su contrato Mega. La integración rellena el calendario `spot-be` con los precios day-ahead belgas; un intervalo sin precio publicado se valora más tarde, nunca a cero. Un precio spot negativo se valora a cero, porque Gladys rechaza un coste negativo.

Las fórmulas son genéricas: compárelas con su contrato y sus facturas.

## Escenas y paneles

- **Disparador** _Precios spot actualizados_: se emite al publicarse nuevos precios. Filtro por precios negativos; variables: número de intervalos, precio más bajo y más alto, precios negativos.
- **Acción** _Actualizar los precios spot_: obtiene los precios ahora (salidas: intervalos, precio más bajo y más alto).
- **Widget** _Precios spot_: precio spot actual, estado del token, última actualización y un botón de actualización.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-mega/issues).
