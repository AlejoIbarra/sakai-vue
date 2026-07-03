import axios from 'axios';

const TENANT_API_URL = 'http://localhost:8080/api/v1';
const AUTH_API_URL = 'http://localhost:8081/api/v1';
const CLINICAL_API_URL = 'http://localhost:8082/api/v1';

// Detectar y configurar el modo demo en local storage
export const isDemoMode = () => {
    return localStorage.getItem('salud_demo_mode') === 'true';
};

export const setDemoMode = (value) => {
    localStorage.setItem('salud_demo_mode', value ? 'true' : 'false');
};

export const getActiveTenant = () => {
    const tenant = localStorage.getItem('salud_active_tenant');
    return tenant ? JSON.parse(tenant) : null;
};

export const setActiveTenant = (tenant) => {
    if (tenant) {
        localStorage.setItem('salud_active_tenant', JSON.stringify(tenant));
    } else {
        localStorage.removeItem('salud_active_tenant');
    }
};

const createInstance = (baseURL) => {
    const instance = axios.create({
        baseURL,
        headers: {
            'Content-Type': 'application/json'
        }
    });

    instance.interceptors.request.use(
        (config) => {
            const token = localStorage.getItem('salud_token');
            if (token) {
                config.headers['Authorization'] = `Bearer ${token}`;
            }
            const tenant = getActiveTenant();
            if (tenant && tenant.id) {
                config.headers['X-Tenant-ID'] = tenant.id;
                config.headers['x-tenant-id'] = tenant.id; // Duplicado por compatibilidad
            }
            return config;
        },
        (error) => Promise.reject(error)
    );

    return instance;
};

export const apiAuth = createInstance(AUTH_API_URL);
export const apiTenant = createInstance(TENANT_API_URL);
export const apiClinical = createInstance(CLINICAL_API_URL);

const allStaffMembers = [
    { id: 'dr-perez', name: 'Dr. Juan Pérez', role: 'Medico', specialty: 'Medicina General', clinicId: 'clinica-sabana' },
    { id: 'dra-bermudez', name: 'Dra. Helena Bermúdez', role: 'Medico', specialty: 'Pediatría', clinicId: 'clinica-sabana' },
    { id: 'enfermero-andres', name: 'Enfermero Andrés Silva', role: 'Enfermero', specialty: 'Enfermería General', clinicId: 'clinica-sabana' },
    
    { id: 'dr-lopez', name: 'Dr. Fernando López', role: 'Medico', specialty: 'Cardiología', clinicId: 'hospital-sanjose' },
    { id: 'dra-restrepo', name: 'Dra. Milena Restrepo', role: 'Medico', specialty: 'Medicina General', clinicId: 'hospital-sanjose' },
    { id: 'enfermera-clara', name: 'Enfermera Clara Torres', role: 'Enfermero', specialty: 'Enfermería General', clinicId: 'hospital-sanjose' },
    
    { id: 'dra-martinez', name: 'Dra. Sandra Martínez', role: 'Medico', specialty: 'Cardiología', clinicId: 'clinica-country' },
    { id: 'dr-soto', name: 'Dr. Gabriel Soto', role: 'Medico', specialty: 'Pediatría', clinicId: 'clinica-country' },
    { id: 'dr-mendoza', name: 'Dr. Carlos Mendoza', role: 'Medico', specialty: 'Medicina General', clinicId: 'clinica-country' },
    { id: 'enfermero-vega', name: 'Enfermero Luis Vega', role: 'Enfermero', specialty: 'Enfermería General', clinicId: 'clinica-country' },
    
    { id: 'dr-guzman', name: 'Dr. Jorge Guzmán', role: 'Medico', specialty: 'Medicina General', clinicId: 'clinica-remedios' },
    { id: 'enfermera-ortiz', name: 'Enfermera Sofía Ortiz', role: 'Enfermero', specialty: 'Enfermería General', clinicId: 'clinica-remedios' }
];

export const getStaffByClinic = (clinicId) => {
    // Cargar IDs de personal de default deshabilitados
    const disabledKey = `salud_disabled_staff_${clinicId}`;
    const disabledRaw = localStorage.getItem(disabledKey);
    let disabledIds = [];
    try {
        disabledIds = disabledRaw ? JSON.parse(disabledRaw) : [];
    } catch (e) {
        console.error(e);
    }

    // 1. Obtener staff base (filtrado por clínica) y excluir deshabilitados
    let list = [...allStaffMembers.filter(s => s.clinicId === clinicId && !disabledIds.includes(s.id))];

    // 2. Obtener usuarios registrados vía RBAC que estén activos y pertenezcan a esta clínica
    const rbacUsersRaw = localStorage.getItem('salud_rbac_users');
    if (rbacUsersRaw) {
        try {
            const rbacUsers = JSON.parse(rbacUsersRaw);
            rbacUsers.forEach(u => {
                if (u.active && u.allowedIPS && u.allowedIPS.includes(clinicId)) {
                    const role = u.role === 'ROLE_DOCTOR' ? 'Medico' : u.role === 'ROLE_NURSE' ? 'Enfermero' : null;
                    if (role) {
                        // Evitar duplicados
                        if (!list.some(s => s.id === u.id || s.email === u.email) && !disabledIds.includes(u.id)) {
                            list.push({
                                id: u.id,
                                name: u.name,
                                role: role,
                                specialty: u.role === 'ROLE_DOCTOR' ? 'Medicina General' : 'Enfermería General',
                                clinicId: clinicId,
                                email: u.email
                            });
                        }
                    }
                }
            });
        } catch (e) {
            console.error('Error loading RBAC users for staff', e);
        }
    }

    // 3. Obtener invitaciones aceptadas y no deshabilitadas
    const invitesRaw = localStorage.getItem('salud_invitations');
    if (invitesRaw) {
        try {
            const invites = JSON.parse(invitesRaw);
            invites.forEach(inv => {
                const inviteClinicId = inv.clinicId || clinicId;
                if (inv.status === 'ACEPTADO' && inviteClinicId === clinicId && !disabledIds.includes(`inv-${inv.id}`)) {
                    const role = inv.role === 'ROLE_DOCTOR' ? 'Medico' : inv.role === 'ROLE_NURSE' ? 'Enfermero' : null;
                    if (role) {
                        if (!list.some(s => s.email === inv.email)) {
                            list.push({
                                id: `inv-${inv.id}`,
                                name: inv.email.split('@')[0].replace('.', ' '),
                                role: role,
                                specialty: inv.speciality || (role === 'Medico' ? 'Medicina General' : 'Enfermería General'),
                                clinicId: clinicId,
                                email: inv.email
                            });
                        }
                    }
                }
            });
        } catch (e) {
            console.error('Error loading invitations for staff', e);
        }
    }

    // Si la lista queda vacía, retornar valores por defecto no deshabilitados
    if (list.length === 0) {
        const fallback = [
            { id: 'dr-perez', name: 'Dr. Juan Pérez', role: 'Medico', specialty: 'Medicina General', clinicId },
            { id: 'enfermero-andres', name: 'Enfermero Andrés Silva', role: 'Enfermero', specialty: 'Enfermería General', clinicId }
        ];
        return fallback.filter(s => !disabledIds.includes(s.id));
    }

    return list;
};
