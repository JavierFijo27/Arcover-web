/** Se ejecuta antes de pintar la página: aplica la elección de animaciones guardada en el navegador. */
export const CLAVE_MOVIMIENTO = "movimiento";

export const guionInicial = `try{if(localStorage.getItem("${CLAVE_MOVIMIENTO}")==="si")document.documentElement.dataset.movimiento="si"}catch{}`;
