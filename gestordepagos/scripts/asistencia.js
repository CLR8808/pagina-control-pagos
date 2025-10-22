document.addEventListener('DOMContentLoaded', function () {
    const CONTRASENA_ADMIN = "admin2025";
    const API_URL = '/.netlify/functions/gestion-invitados';

    // Función para hacer llamadas a la API
    async function llamarAPI(accion, datos = {}) {
        try {
            const response = await fetch(API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    action: accion,
                    data: datos
                })
            });

            if (!response.ok) {
                throw new Error(`Error HTTP: ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            console.error('Error en API:', error);
            throw error;
        }
    }

    // Cargar clientes desde Supabase
    async function cargarInvitados() {
        try {
            const data = await llamarAPI('obtener');
            return data;
        } catch (error) {
            console.error('Error cargando de Supabase:', error);
            // Fallback a localStorage
            const invitadosGuardados = localStorage.getItem('clientesControlPagos');
            if (invitadosGuardados) {
                return JSON.parse(invitadosGuardados);
            } else {
                // Datos de ejemplo iniciales
                return [
                    {
                        id: 1,
                        nombre: "Empresa Ejemplo S.A.",
                        personas: 3,
                        asistencia: "Confirmada",
                        estado_pago: "Pagado",
                        monto_pagado: 15000
                    },
                    {
                        id: 2,
                        nombre: "Consultoría Digital",
                        personas: 1,
                        asistencia: "Confirmada",
                        estado_pago: "Parcial",
                        monto_pagado: 5000
                    }
                ];
            }
        }
    }

    // Guardar en localStorage como backup
    function guardarInvitadosLocal(invitados) {
        localStorage.setItem('clientesControlPagos', JSON.stringify(invitados));
    }

    // Elementos del DOM
    const listaInvitados = document.getElementById('lista-invitados');
    const totalInvitados = document.getElementById('total-invitados');
    const confirmados = document.getElementById('confirmados');
    const pagadosCompletos = document.getElementById('pagados-completos');
    const montoRecaudado = document.getElementById('monto-recaudado');
    const buscarInvitado = document.getElementById('buscar-invitado');
    const filtrarEstado = document.getElementById('filtrar-estado');
    const agregarInvitadoBtn = document.getElementById('agregar-invitado');

    // Elementos de modales
    const modalInvitado = document.getElementById('modal-invitado');
    const modalContrasena = document.getElementById('modal-contrasena');
    const formInvitado = document.getElementById('form-invitado');
    const contrasenaInput = document.getElementById('contrasena-input');
    const verificarContrasenaBtn = document.getElementById('verificar-contrasena');
    const cancelarContrasenaBtn = document.getElementById('cancelar-contrasena');
    const cancelarInvitadoBtn = document.getElementById('cancelar-invitado');

    // Variables de estado
    let accionActual = 'agregar';
    let invitadoEditando = null;
    let invitados = [];

    // Función para inicializar
    async function inicializar() {
        try {
            invitados = await cargarInvitados();
            renderizarInvitados();
            console.log('Datos cargados desde Supabase');
        } catch (error) {
            console.log('Usando datos locales de backup');
        }
    }

    // Función para renderizar la lista de clientes
    function renderizarInvitados(lista = invitados) {
        listaInvitados.innerHTML = '';

        if (lista.length === 0) {
            listaInvitados.innerHTML = `
                <div class="fila-participante" style="text-align: center; grid-template-columns: 1fr;">
                    <div>No hay clientes registrados en el sistema</div>
                </div>
            `;
            return;
        }

        lista.forEach(invitado => {
            const fila = document.createElement('div');
            fila.className = 'fila-participante';

            let claseEstadoPago = '';
            let textoEstadoPago = '';

            const estadoPago = invitado.estado_pago || invitado.estadoPago;
            const montoPagado = invitado.monto_pagado || invitado.montoPagado;

            if (estadoPago === 'Pagado') {
                claseEstadoPago = 'pagado';
                textoEstadoPago = 'Completado';
            } else if (estadoPago === 'Parcial') {
                claseEstadoPago = 'parcial';
                textoEstadoPago = 'Parcial';
            } else {
                claseEstadoPago = 'pendiente';
                textoEstadoPago = 'Pendiente';
            }

            // Convertir "Confirmada" a "Activo" y "Pendiente" a "Inactivo"
            const estadoCliente = invitado.asistencia === 'Confirmada' ? 'Activo' : 'Inactivo';

            fila.innerHTML = `
                <div><strong>${invitado.nombre}</strong> <span style="color: #666; font-size: 0.9em;">(${invitado.personas} servicios)</span></div>
                <div>${estadoCliente}</div>
                <div><span class="estado-pago ${claseEstadoPago}">${textoEstadoPago}</span></div>
                <div><strong>$${montoPagado.toLocaleString()} MXN</strong></div>
                <div class="acciones">
                    <button class="boton-accion boton-editar" data-id="${invitado.id}">
                        <i class="fas fa-edit"></i>
                        Editar
                    </button>
                    <button class="boton-accion boton-eliminar" data-id="${invitado.id}">
                        <i class="fas fa-trash"></i>
                        Eliminar
                    </button>
                </div>
            `;

            listaInvitados.appendChild(fila);
        });

        actualizarEstadisticas();
    }

    // Función para actualizar las estadísticas
    function actualizarEstadisticas() {
        const total = invitados.length;
        const confirmadosCount = invitados.filter(i => i.asistencia === 'Confirmada').length;
        const pagadosCount = invitados.filter(i => (i.estado_pago || i.estadoPago) === 'Pagado').length;
        const montoTotal = invitados.reduce((sum, i) => sum + (i.monto_pagado || i.montoPagado), 0);

        totalInvitados.textContent = total;
        confirmados.textContent = confirmadosCount;
        pagadosCompletos.textContent = pagadosCount;
        montoRecaudado.textContent = `$${montoTotal.toLocaleString()}`;
    }

    // Función para filtrar clientes
    function filtrarInvitados() {
        const textoBusqueda = buscarInvitado.value.toLowerCase();
        const estadoFiltro = filtrarEstado.value;

        let listaFiltrada = invitados;

        if (textoBusqueda) {
            listaFiltrada = listaFiltrada.filter(invitado =>
                invitado.nombre.toLowerCase().includes(textoBusqueda)
            );
        }

        if (estadoFiltro !== 'todos') {
            if (estadoFiltro === 'confirmado') {
                listaFiltrada = listaFiltrada.filter(invitado => invitado.asistencia === 'Confirmada');
            } else if (estadoFiltro === 'pendiente') {
                listaFiltrada = listaFiltrada.filter(invitado => invitado.asistencia === 'Pendiente');
            } else if (estadoFiltro === 'pagado') {
                listaFiltrada = listaFiltrada.filter(invitado => (invitado.estado_pago || invitado.estadoPago) === 'Pagado');
            }
        }

        renderizarInvitados(listaFiltrada);
    }

    // Función para mostrar modal de contraseña
    function mostrarModalContrasena(accion) {
        accionActual = accion;
        contrasenaInput.value = '';
        modalContrasena.style.display = 'flex';
        contrasenaInput.focus();
    }

    // Función para ocultar modal de contraseña
    function ocultarModalContrasena() {
        modalContrasena.style.display = 'none';
    }

    // Función para mostrar modal de cliente
    function mostrarModalInvitado(invitado = null) {
        const titulo = document.getElementById('modal-titulo');

        if (invitado) {
            titulo.textContent = 'Editar Cliente';
            document.getElementById('nombre-invitado').value = invitado.nombre;
            document.getElementById('personas-invitado').value = invitado.personas;
            document.getElementById('asistencia-invitado').value = invitado.asistencia;
            document.getElementById('estado-pago-invitado').value = invitado.estado_pago || invitado.estadoPago;
            document.getElementById('monto-pagado-invitado').value = invitado.monto_pagado || invitado.montoPagado;
            invitadoEditando = invitado;
        } else {
            titulo.textContent = 'Nuevo Cliente';
            formInvitado.reset();
            invitadoEditando = null;
        }

        modalInvitado.style.display = 'flex';
    }

    // Función para ocultar modal de cliente
    function ocultarModalInvitado() {
        modalInvitado.style.display = 'none';
        formInvitado.reset();
        invitadoEditando = null;
    }

    // Función para verificar contraseña
    function verificarContrasena() {
        return contrasenaInput.value === CONTRASENA_ADMIN;
    }

    // Función para agregar cliente
    function agregarInvitado() {
        mostrarModalContrasena('agregar');
    }

    // Función para editar cliente
    function editarInvitado(id) {
        const invitado = invitados.find(i => i.id === id);
        if (!invitado) return;
        invitadoEditando = invitado;
        mostrarModalContrasena('editar');
    }

    // Función para eliminar cliente
    function eliminarInvitado(id) {
        const invitado = invitados.find(i => i.id === id);
        if (!invitado) return;
        invitadoEditando = invitado;
        mostrarModalContrasena('eliminar');
    }

    // Función para procesar el formulario
    async function procesarFormularioInvitado(event) {
        event.preventDefault();

        const nombre = document.getElementById('nombre-invitado').value;
        const personas = parseInt(document.getElementById('personas-invitado').value);
        const asistencia = document.getElementById('asistencia-invitado').value;
        const estadoPago = document.getElementById('estado-pago-invitado').value;
        const montoPagado = parseInt(document.getElementById('monto-pagado-invitado').value);

        const datosInvitado = {
            nombre,
            personas,
            asistencia,
            estadoPago,
            montoPagado
        };

        try {
            if (accionActual === 'agregar') {
                const nuevoInvitado = await llamarAPI('agregar', datosInvitado);
                invitados.unshift(nuevoInvitado); // Agregar al inicio
                alert('✅ Cliente agregado al sistema');
            } else if (accionActual === 'editar' && invitadoEditando) {
                datosInvitado.id = invitadoEditando.id;
                await llamarAPI('editar', datosInvitado);

                // Actualizar localmente
                Object.assign(invitadoEditando, {
                    nombre,
                    personas,
                    asistencia,
                    estado_pago: estadoPago,
                    monto_pagado: montoPagado
                });

                alert('✅ Cliente actualizado en el sistema');
            }

            guardarInvitadosLocal(invitados); // Backup
            ocultarModalInvitado();
            renderizarInvitados();

        } catch (error) {
            console.error('Error con Supabase, usando localStorage:', error);
            // Fallback a localStorage
            if (accionActual === 'agregar') {
                datosInvitado.id = Date.now();
                invitados.unshift(datosInvitado);
                alert('⚠️ Cliente agregado (modo local - error de conexión)');
            } else if (accionActual === 'editar' && invitadoEditando) {
                Object.assign(invitadoEditando, datosInvitado);
                alert('⚠️ Cliente actualizado (modo local - error de conexión)');
            }

            guardarInvitadosLocal(invitados);
            ocultarModalInvitado();
            renderizarInvitados();
        }
    }

    // Función para procesar eliminación
    async function procesarEliminacion() {
        try {
            await llamarAPI('eliminar', { id: invitadoEditando.id });
            invitados = invitados.filter(i => i.id !== invitadoEditando.id);
            guardarInvitadosLocal(invitados);
            renderizarInvitados();
            alert('✅ Cliente eliminado del sistema');
        } catch (error) {
            console.error('Error eliminando de Supabase:', error);
            // Fallback a localStorage
            invitados = invitados.filter(i => i.id !== invitadoEditando.id);
            guardarInvitadosLocal(invitados);
            renderizarInvitados();
            alert('⚠️ Cliente eliminado (modo local - error de conexión)');
        }
    }

    // Event Listeners
    buscarInvitado.addEventListener('input', filtrarInvitados);
    filtrarEstado.addEventListener('change', filtrarInvitados);
    agregarInvitadoBtn.addEventListener('click', agregarInvitado);

    formInvitado.addEventListener('submit', procesarFormularioInvitado);
    cancelarInvitadoBtn.addEventListener('click', ocultarModalInvitado);

    verificarContrasenaBtn.addEventListener('click', function () {
        if (!verificarContrasena()) {
            alert("❌ Contraseña incorrecta");
            return;
        }

        ocultarModalContrasena();

        if (accionActual === 'agregar') {
            mostrarModalInvitado();
        } else if (accionActual === 'editar') {
            mostrarModalInvitado(invitadoEditando);
        } else if (accionActual === 'eliminar') {
            const confirmar = confirm(`¿Eliminar a ${invitadoEditando.nombre} del sistema?`);
            if (confirmar) {
                procesarEliminacion();
            }
        }
    });

    cancelarContrasenaBtn.addEventListener('click', ocultarModalContrasena);

    // Delegación de eventos
    document.addEventListener('click', function (e) {
        if (e.target.classList.contains('boton-editar') || e.target.closest('.boton-editar')) {
            const button = e.target.classList.contains('boton-editar') ? e.target : e.target.closest('.boton-editar');
            const id = parseInt(button.getAttribute('data-id'));
            editarInvitado(id);
        }

        if (e.target.classList.contains('boton-eliminar') || e.target.closest('.boton-eliminar')) {
            const button = e.target.classList.contains('boton-eliminar') ? e.target : e.target.closest('.boton-eliminar');
            const id = parseInt(button.getAttribute('data-id'));
            eliminarInvitado(id);
        }
    });

    // Cerrar modales al hacer clic fuera
    window.addEventListener('click', function (e) {
        if (e.target === modalInvitado) ocultarModalInvitado();
        if (e.target === modalContrasena) ocultarModalContrasena();
    });

    // Inicializar
    inicializar();
    console.log('Sistema ControlPagos cargado correctamente');
});