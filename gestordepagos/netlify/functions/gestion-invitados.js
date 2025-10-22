const { createClient } = require('@supabase/supabase-js');

exports.handler = async function(event, context) {
    console.log('Función ejecutándose...', event.httpMethod);
    
    // Configurar CORS
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Allow-Methods': 'POST, OPTIONS, GET',
        'Content-Type': 'application/json'
    };

    // Manejar preflight CORS
    if (event.httpMethod === 'OPTIONS') {
        return {
            statusCode: 200,
            headers: headers,
            body: ''
        };
    }

    // Solo permitir POST
    if (event.httpMethod !== 'POST') {
        return { 
            statusCode: 405, 
            headers: headers,
            body: JSON.stringify({ error: 'Método no permitido' }) 
        };
    }

    try {
        // Verificar que el body existe
        if (!event.body) {
            throw new Error('Body vacío');
        }

        const { action, data } = JSON.parse(event.body);
        console.log('Acción recibida:', action);

        // Validar variables de entorno
        if (!process.env.SUPABASE_URL || !process.env.SUPABASE_KEY) {
            throw new Error('Variables de entorno de Supabase no configuradas');
        }

        // Crear cliente de Supabase
        const supabase = createClient(
            process.env.SUPABASE_URL,
            process.env.SUPABASE_KEY
        );

        let result;

        switch (action) {
            case 'obtener':
                console.log('Obteniendo invitados...');
                const { data: invitados, error: errorObtener } = await supabase
                    .from('invitados')
                    .select('*')
                    .order('created_at', { ascending: false });
                
                if (errorObtener) {
                    console.error('Error obteniendo datos:', errorObtener);
                    throw errorObtener;
                }
                result = invitados || [];
                break;

            case 'agregar':
                console.log('Agregando invitado:', data);
                const { data: nuevoInvitado, error: errorAgregar } = await supabase
                    .from('invitados')
                    .insert([{
                        nombre: data.nombre,
                        personas: data.personas,
                        asistencia: data.asistencia,
                        estado_pago: data.estadoPago,
                        monto_pagado: data.montoPagado
                    }])
                    .select();
                
                if (errorAgregar) {
                    console.error('Error agregando:', errorAgregar);
                    throw errorAgregar;
                }
                result = nuevoInvitado[0];
                break;

            case 'editar':
                console.log('Editando invitado:', data.id);
                const { error: errorEditar } = await supabase
                    .from('invitados')
                    .update({
                        nombre: data.nombre,
                        personas: data.personas,
                        asistencia: data.asistencia,
                        estado_pago: data.estadoPago,
                        monto_pagado: data.montoPagado
                    })
                    .eq('id', data.id);
                
                if (errorEditar) {
                    console.error('Error editando:', errorEditar);
                    throw errorEditar;
                }
                result = { success: true };
                break;

            case 'eliminar':
                console.log('Eliminando invitado:', data.id);
                const { error: errorEliminar } = await supabase
                    .from('invitados')
                    .delete()
                    .eq('id', data.id);
                
                if (errorEliminar) {
                    console.error('Error eliminando:', errorEliminar);
                    throw errorEliminar;
                }
                result = { success: true };
                break;

            default:
                return {
                    statusCode: 400,
                    headers: headers,
                    body: JSON.stringify({ error: 'Acción no válida: ' + action })
                };
        }

        console.log('Operación exitosa:', result);
        return {
            statusCode: 200,
            headers: headers,
            body: JSON.stringify(result)
        };

    } catch (error) {
        console.error('Error en función:', error);
        return {
            statusCode: 500,
            headers: headers,
            body: JSON.stringify({ 
                error: 'Error interno del servidor',
                message: error.message,
                details: error.details || 'Sin detalles adicionales'
            })
        };
    }
};