// JavaScript Vanilla. Sin async/await: solo .then() y .catch().

// ---------- Service Worker ----------
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js')
      .then((registro) => console.log('[SW] Registrado con scope:', registro.scope))
      .catch((error) => console.error('[SW] Fallo el registro:', error));
  });
}

// ---------- Instalabilidad ----------
let eventoInstalacionDiferido = null;
const btnInstalar = document.getElementById('btn-instalar');

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  eventoInstalacionDiferido = event;
  btnInstalar.hidden = false;
});

btnInstalar.addEventListener('click', () => {
  if (!eventoInstalacionDiferido) return;

  eventoInstalacionDiferido.prompt();
  eventoInstalacionDiferido.userChoice
    .then((resultado) => {
      if (resultado.outcome === 'accepted') btnInstalar.hidden = true;
    })
    .catch((error) => console.error('[Install] Error:', error))
    .finally(() => { eventoInstalacionDiferido = null; });
});

window.addEventListener('appinstalled', () => {
  btnInstalar.hidden = true;
  eventoInstalacionDiferido = null;
});

// ---------- Geolocalización (UI) ----------
const mensajeEstado = document.getElementById('mensaje-estado');
const avisoPermiso = document.getElementById('aviso-permiso');
const resultado = document.getElementById('resultado');
const zonaManual = document.getElementById('zona-manual');
const ayudaPermiso = document.getElementById('ayuda-permiso');
const etiquetaPrecision = document.getElementById('etiqueta-precision');

function mostrarMensaje(texto) {
  mensajeEstado.textContent = texto;
}

// Muestra coordenadas y clasifica la precisión (umbral: 30 m)
function mostrarUbicacion(ubicacion) {
  document.getElementById('dato-lat').textContent = ubicacion.latitud.toFixed(5);
  document.getElementById('dato-lon').textContent = ubicacion.longitud.toFixed(5);
  document.getElementById('dato-precision').textContent = ubicacion.precisionMetros;

  if (ubicacion.precisionMetros < 30) {
    etiquetaPrecision.textContent = 'Precisión GPS Alta';
    etiquetaPrecision.className = 'etiqueta alta';
  } else {
    etiquetaPrecision.textContent = 'Ubicación Aproximada (Wi-Fi / IP)';
    etiquetaPrecision.className = 'etiqueta aproximada';
  }

  resultado.hidden = false;
  zonaManual.hidden = true;
  mostrarMensaje('Ubicación adjuntada.');
}

// Plan B: selector manual (con ayuda extra si el permiso está denegado)
function habilitarSelectorManualZona(mostrarAyuda) {
  resultado.hidden = true;
  zonaManual.hidden = false;
  ayudaPermiso.hidden = !mostrarAyuda;
}

// Lectura real. Se llama solo desde un clic (requisito de iOS).
function pedirUbicacion() {
  mostrarMensaje('Obteniendo coordenadas...');

  return obtenerUbicacionActual()
    .then(mostrarUbicacion)
    .catch((error) => {
      mostrarMensaje(error.message);
      habilitarSelectorManualZona(false);
    });
}

// Paso 1: consultar estado del permiso y decidir el flujo
document.getElementById('btn-ubicacion').addEventListener('click', () => {
  avisoPermiso.hidden = true;

  consultarEstadoPermisoGeo().then((estado) => {
    if (estado === 'granted') {
      pedirUbicacion();
    } else if (estado === 'denied') {
      mostrarMensaje('El permiso de ubicación está bloqueado.');
      habilitarSelectorManualZona(true);
    } else {
      avisoPermiso.hidden = false; // 'prompt': pre-permiso
    }
  });
});

// Paso 2: consentimiento explícito -> diálogo nativo
document.getElementById('btn-confirmar-permiso').addEventListener('click', () => {
  avisoPermiso.hidden = true;
  pedirUbicacion();
});

// Zona elegida manualmente
document.getElementById('select-zona').addEventListener('change', (event) => {
  if (event.target.value) {
    mostrarMensaje('Zona seleccionada manualmente: ' + event.target.value);
  }
});
