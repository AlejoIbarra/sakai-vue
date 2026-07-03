<script setup>
import { ref, onMounted } from 'vue';
import { useToast } from 'primevue/usetoast';
import { getActiveTenant } from '@/service/api';

const toast = useToast();
const activeTenant = ref(getActiveTenant());
const activeTab = ref('0');

const users = ref([]);
const displayUserDialog = ref(false);
const submitted = ref(false);

const rbacPermissions = ref({});

const rolesList = [
    { value: 'ROLE_SUPER_ADMIN', label: 'Super Administrador', desc: 'Acceso total y configuración de EPS/IPS globales.' },
    { value: 'ROLE_CLINIC_ADMIN', label: 'Administrador de Sede (IPS)', desc: 'Gestión local de personal, SMTP, logos y citas.' },
    { value: 'ROLE_DOCTOR', label: 'Médico Profesional', desc: 'Atención médica general y especializada, historias clínicas.' },
    { value: 'ROLE_NURSE', label: 'Enfermero/a de Apoyo', desc: 'Registro de signos vitales, triage y control de agendas.' },
    { value: 'ROLE_EPS_AUDITOR', label: 'Auditor de Aseguradora (EPS)', desc: 'Auditoría y control de calidad sobre afiliados específicos.' }
];

const availablePermissions = [
    { key: 'read_records', label: 'Visualizar Historias', desc: 'Permiso para buscar y leer el historial clínico de pacientes.' },
    { key: 'write_records', label: 'Registrar Consultas/Evoluciones', desc: 'Permiso para registrar nuevas notas, diagnósticos y plan de manejo.' },
    { key: 'manage_schedules', label: 'Configurar Horarios Médicos', desc: 'Permiso para estructurar y editar los turnos semanales del personal.' },
    { key: 'manage_appointments', label: 'Agendar/Controlar Citas', desc: 'Permiso para reservar, cancelar o reasignar franjas horarias.' },
    { key: 'manage_visual_identity', label: 'Configurar Identidad Visual', desc: 'Permiso para cambiar logos de EPS/Sede y credenciales de servidor.' },
    { key: 'audit_eps_records', label: 'Auditar Registros de EPS', desc: 'Permiso exclusivo de inspección y auditoría sobre afiliados.' },
    { key: 'manage_clinics', label: 'Registrar Sedes Clínicas', desc: 'Permiso para crear y activar nuevas clínicas (IPS) en el tenant.' }
];

const availableClinics = ref([
    { id: 'clinica-sabana', name: 'Clínica Infantil de la Sabana', type: 'IPS' },
    { id: 'hospital-sanjose', name: 'Hospital Infantil de San José', type: 'IPS' },
    { id: 'clinica-country', name: 'Clínica del Country', type: 'IPS' },
    { id: 'clinica-remedios', name: 'Clínica de Los Remedios', type: 'IPS' }
]);

const availableEps = [
    { id: 'sura', name: 'EPS SURA' },
    { id: 'sanitas', name: 'EPS Sanitas' },
    { id: 'compensar', name: 'Compensar EPS' },
    { id: 'coosalud', name: 'Coosalud' },
    { id: 'nueva-eps', name: 'Nueva EPS' }
];

const defaultRBACUsers = [
    {
        id: '1',
        name: 'Alejandro Ibarra',
        email: 'alejandro.ibarra@projectsalud.com',
        role: 'ROLE_SUPER_ADMIN',
        active: true,
        allowedIPS: ['clinica-sabana', 'hospital-sanjose', 'clinica-country', 'clinica-remedios'],
        allowedEPS: ['sura', 'sanitas', 'compensar', 'coosalud', 'nueva-eps']
    },
    {
        id: '2',
        name: 'Dr. Juan Pérez',
        email: 'juan.perez@salud.com',
        role: 'ROLE_DOCTOR',
        active: true,
        allowedIPS: ['clinica-sabana', 'hospital-sanjose'],
        allowedEPS: ['sura', 'sanitas', 'compensar']
    },
    {
        id: '3',
        name: 'Dra. Helena Bermúdez',
        email: 'helena.bermudez@salud.com',
        role: 'ROLE_DOCTOR',
        active: true,
        allowedIPS: ['hospital-sanjose', 'clinica-country'],
        allowedEPS: ['sanitas', 'coosalud']
    },
    {
        id: '4',
        name: 'Auditor EPS SURA (Carlos Gómez)',
        email: 'carlos.gomez@sura.com.co',
        role: 'ROLE_EPS_AUDITOR',
        active: true,
        allowedIPS: ['clinica-sabana', 'hospital-sanjose', 'clinica-country'],
        allowedEPS: ['sura']
    },
    {
        id: '5',
        name: 'Enfermera Clara Torres',
        email: 'clara.torres@salud.com',
        role: 'ROLE_NURSE',
        active: true,
        allowedIPS: ['clinica-sabana'],
        allowedEPS: ['sura', 'sanitas', 'compensar', 'coosalud', 'nueva-eps']
    }
];

const defaultRBACPermissions = {
    ROLE_SUPER_ADMIN: { read_records: true, write_records: true, manage_schedules: true, manage_appointments: true, manage_visual_identity: true, audit_eps_records: true, manage_clinics: true },
    ROLE_CLINIC_ADMIN: { read_records: true, write_records: false, manage_schedules: true, manage_appointments: true, manage_visual_identity: true, audit_eps_records: false, manage_clinics: false },
    ROLE_DOCTOR: { read_records: true, write_records: true, manage_schedules: false, manage_appointments: true, manage_visual_identity: false, audit_eps_records: false, manage_clinics: false },
    ROLE_NURSE: { read_records: true, write_records: false, manage_schedules: false, manage_appointments: true, manage_visual_identity: false, audit_eps_records: false, manage_clinics: false },
    ROLE_EPS_AUDITOR: { read_records: true, write_records: false, manage_schedules: false, manage_appointments: false, manage_visual_identity: false, audit_eps_records: true, manage_clinics: false }
};

const currentUser = ref({
    id: '',
    name: '',
    email: '',
    role: 'ROLE_DOCTOR',
    active: true,
    allowedIPS: [],
    allowedEPS: []
});

const loadRBACData = () => {
    // Cargar Clínicas registradas en el sistema para mapear
    const storedClinics = localStorage.getItem('salud_mock_clinics');
    if (storedClinics) {
        try {
            const parsedClinics = JSON.parse(storedClinics);
            if (parsedClinics && parsedClinics.length > 0) {
                availableClinics.value = parsedClinics.map(c => ({
                    id: c.id,
                    name: c.name,
                    type: c.type || 'IPS'
                }));
            }
        } catch (e) {
            console.error('Error parsing stored clinics', e);
        }
    }

    // Cargar Usuarios
    const storedUsers = localStorage.getItem('salud_rbac_users');
    if (storedUsers) {
        users.value = JSON.parse(storedUsers);
    } else {
        localStorage.setItem('salud_rbac_users', JSON.stringify(defaultRBACUsers));
        users.value = defaultRBACUsers;
    }

    // Cargar Matriz de Permisos
    const storedPermissions = localStorage.getItem('salud_rbac_permissions');
    if (storedPermissions) {
        rbacPermissions.value = JSON.parse(storedPermissions);
    } else {
        localStorage.setItem('salud_rbac_permissions', JSON.stringify(defaultRBACPermissions));
        rbacPermissions.value = defaultRBACPermissions;
    }
};

const openNewUser = () => {
    currentUser.value = {
        id: '',
        name: '',
        email: '',
        role: 'ROLE_DOCTOR',
        active: true,
        allowedIPS: [availableClinics.value[0]?.id],
        allowedEPS: ['sura', 'sanitas']
    };
    submitted.value = false;
    displayUserDialog.value = true;
};

const editUser = (user) => {
    currentUser.value = {
        ...user,
        allowedIPS: user.allowedIPS ? [...user.allowedIPS] : [],
        allowedEPS: user.allowedEPS ? [...user.allowedEPS] : []
    };
    submitted.value = false;
    displayUserDialog.value = true;
};

const saveUser = () => {
    submitted.value = true;
    if (!currentUser.value.name.trim() || !currentUser.value.email.trim()) {
        toast.add({ severity: 'warn', summary: 'Campos requeridos', detail: 'Debe ingresar nombre y correo electrónico.', life: 3000 });
        return;
    }

    if (currentUser.value.id) {
        // Editar usuario
        const index = users.value.findIndex(u => u.id === currentUser.value.id);
        if (index !== -1) {
            users.value[index] = { ...currentUser.value };
            toast.add({ severity: 'success', summary: 'Usuario Actualizado', detail: `Se guardaron los accesos de ${currentUser.value.name}.`, life: 3000 });
        }
    } else {
        // Nuevo usuario
        const newUserObj = {
            ...currentUser.value,
            id: Math.random().toString()
        };
        users.value.push(newUserObj);
        toast.add({ severity: 'success', summary: 'Usuario Creado', detail: `Se registró a ${currentUser.value.name} en el sistema.`, life: 3000 });
    }

    localStorage.setItem('salud_rbac_users', JSON.stringify(users.value));
    displayUserDialog.value = false;
};

const deleteUser = (id) => {
    users.value = users.value.filter(u => u.id !== id);
    localStorage.setItem('salud_rbac_users', JSON.stringify(users.value));
    toast.add({ severity: 'info', summary: 'Usuario Eliminado', detail: 'El usuario fue removido de la base de datos de accesos.', life: 3000 });
};

const savePermissionsMatrix = () => {
    localStorage.setItem('salud_rbac_permissions', JSON.stringify(rbacPermissions.value));
    toast.add({ severity: 'success', summary: 'Matriz Guardada', detail: 'La matriz de control de acceso basada en roles (RBAC) fue actualizada.', life: 3000 });
};

const getRoleLabel = (roleVal) => {
    const found = rolesList.find(r => r.value === roleVal);
    return found ? found.label : roleVal;
};

const getClinicNames = (ids) => {
    if (!ids || ids.length === 0) return 'Ninguna';
    if (ids.length === availableClinics.value.length) return 'Todas (Acceso Completo)';
    return ids.map(id => {
        const c = availableClinics.value.find(clinic => clinic.id === id);
        return c ? c.name.split(' ').pop() : id; // Short name for table space
    }).join(', ');
};

const getEpsNames = (ids) => {
    if (!ids || ids.length === 0) return 'Ninguna';
    if (ids.length === availableEps.length) return 'Todas';
    return ids.map(id => {
        const e = availableEps.find(eps => eps.id === id);
        return e ? e.name.replace('EPS ', '') : id;
    }).join(', ');
};

onMounted(() => {
    loadRBACData();
});
</script>

<template>
    <Toast />

    <div class="grid grid-cols-12 gap-6">
        <!-- Banner informativo -->
        <div class="col-span-12">
            <div class="bg-blue-600/10 border border-blue-500/20 text-blue-700 p-5 rounded-2xl flex items-start gap-4 shadow-sm">
                <div class="w-10 h-10 rounded-xl bg-blue-500/15 flex items-center justify-center text-blue-600 shrink-0">
                    <i class="pi pi-shield text-xl animate-pulse"></i>
                </div>
                <div>
                    <h4 class="font-bold text-sm text-slate-800">Control de Acceso Basado en Roles (RBAC) y Entidades (EPS/IPS)</h4>
                    <p class="text-xs text-slate-500 mt-1 leading-relaxed">
                        Este panel central permite mapear las credenciales de seguridad de todo el personal de la clínica. Regule los permisos de escritura/lectura y restrinja el acceso de los profesionales médicos o auditores únicamente a las IPS y EPS autorizadas por contrato.
                    </p>
                </div>
            </div>
        </div>

        <div class="col-span-12">
            <Tabs v-model:value="activeTab">
                <TabList class="bg-white border-b border-slate-200 p-2 rounded-t-2xl flex gap-4">
                    <Tab value="0" class="px-4 py-2 font-bold text-sm cursor-pointer rounded-lg hover:bg-slate-100" activeClass="bg-blue-600/10 text-blue-600"> Gestión de Usuarios y Accesos </Tab>
                    <Tab value="1" class="px-4 py-2 font-bold text-sm cursor-pointer rounded-lg hover:bg-slate-100" activeClass="bg-blue-600/10 text-blue-600"> Matriz de Roles y Permisos </Tab>
                </TabList>

                <TabPanels class="bg-white border border-t-0 border-slate-200 p-6 rounded-b-2xl shadow-sm">
                    <!-- Tab Panel 0: Users and entity assignment -->
                    <TabPanel value="0" class="space-y-6">
                        <div class="flex justify-between items-center">
                            <div>
                                <h4 class="font-extrabold text-slate-800 text-sm m-0">Directorio de Usuarios Autorizados</h4>
                                <p class="text-xs text-slate-400">Total de cuentas mapeadas en la federación: {{ users.length }}</p>
                            </div>
                            <Button label="Registrar Nuevo Usuario" icon="pi pi-user-plus" class="p-button bg-blue-600 hover:bg-blue-700 border-blue-600 font-semibold px-4 py-2.5 rounded-xl text-white text-xs shadow-sm" @click="openNewUser" />
                        </div>

                        <DataTable :value="users" class="p-datatable-sm" responsiveLayout="scroll">
                            <template #empty>
                                <div class="text-center py-12 text-slate-500">No hay usuarios registrados en este módulo.</div>
                            </template>

                            <Column field="name" header="Nombre Completo" :sortable="true" class="font-bold text-slate-700 text-xs"></Column>
                            <Column field="email" header="Correo Electrónico" :sortable="true" class="text-xs font-mono"></Column>
                            
                            <Column field="role" header="Rol Clínico" :sortable="true">
                                <template #body="slotProps">
                                    <span class="text-xs px-2 py-0.5 rounded font-bold" :class="{
                                        'bg-purple-100 text-purple-700': slotProps.data.role === 'ROLE_SUPER_ADMIN',
                                        'bg-blue-100 text-blue-700': slotProps.data.role === 'ROLE_CLINIC_ADMIN',
                                        'bg-green-100 text-green-700': slotProps.data.role === 'ROLE_DOCTOR',
                                        'bg-amber-100 text-amber-700': slotProps.data.role === 'ROLE_NURSE',
                                        'bg-sky-100 text-sky-700': slotProps.data.role === 'ROLE_EPS_AUDITOR'
                                    }">
                                        {{ getRoleLabel(slotProps.data.role) }}
                                    </span>
                                </template>
                            </Column>

                            <Column header="Acceso IPS (Sedes)">
                                <template #body="slotProps">
                                    <span class="text-xs font-semibold text-slate-600">
                                        {{ getClinicNames(slotProps.data.allowedIPS) }}
                                    </span>
                                </template>
                            </Column>

                            <Column header="Auditoría EPS">
                                <template #body="slotProps">
                                    <span class="text-xs font-bold text-slate-500">
                                        {{ getEpsNames(slotProps.data.allowedEPS) }}
                                    </span>
                                </template>
                            </Column>

                            <Column field="active" header="Estado" :sortable="true">
                                <template #body="slotProps">
                                    <Tag :severity="slotProps.data.active ? 'success' : 'danger'" :value="slotProps.data.active ? 'ACTIVO' : 'INACTIVO'" />
                                </template>
                            </Column>

                            <Column header="Acciones" headerStyle="width: 8rem; text-align: center;">
                                <template #body="slotProps">
                                    <div class="flex gap-2 justify-center">
                                        <Button icon="pi pi-pencil" class="p-button-text p-button-rounded text-blue-600 hover:bg-blue-50" @click="editUser(slotProps.data)" />
                                        <Button icon="pi pi-trash" class="p-button-text p-button-rounded text-red-500 hover:bg-red-50" @click="deleteUser(slotProps.data.id)" />
                                    </div>
                                </template>
                            </Column>
                        </DataTable>
                    </TabPanel>

                    <!-- Tab Panel 1: Permissions Grid (RBAC Matrix) -->
                    <TabPanel value="1" class="space-y-6">
                        <div>
                            <h4 class="font-extrabold text-slate-800 text-sm">Matriz de Privilegios Basada en Roles (RBAC)</h4>
                            <p class="text-xs text-slate-500 mt-1">Habilite o deshabilite las capacidades de cada perfil del personal. El sistema adaptará automáticamente el panel de control según la matriz guardada.</p>
                        </div>

                        <div class="overflow-x-auto border border-slate-200 rounded-2xl shadow-xs bg-slate-50">
                            <table class="w-full text-left border-collapse">
                                <thead>
                                    <tr class="bg-slate-100 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                                        <th class="p-4 w-60">Permiso / Operación</th>
                                        <th v-for="r in rolesList" :key="r.value" class="p-4 text-center">
                                            <div>{{ r.label }}</div>
                                            <div class="text-[9px] font-normal text-slate-405 lowercase mt-0.5 normal-case">{{ r.value }}</div>
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr v-for="p in availablePermissions" :key="p.key" class="border-b border-slate-200 hover:bg-white transition-colors">
                                        <td class="p-4">
                                            <div class="font-bold text-slate-800 text-xs">{{ p.label }}</div>
                                            <div class="text-[10px] text-slate-450 mt-0.5">{{ p.desc }}</div>
                                        </td>
                                        <td v-for="r in rolesList" :key="r.value" class="p-4 text-center">
                                            <Checkbox 
                                                v-if="rbacPermissions[r.value]" 
                                                v-model="rbacPermissions[r.value][p.key]" 
                                                binary 
                                                :disabled="r.value === 'ROLE_SUPER_ADMIN'" 
                                                class="justify-center"
                                            />
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>

                        <div class="flex justify-end pt-3">
                            <Button @click="savePermissionsMatrix" type="button" label="Guardar Matriz RBAC" icon="pi pi-save" class="p-button bg-blue-600 hover:bg-blue-700 border-blue-600 text-white font-semibold px-5 rounded-xl shadow-sm text-xs" />
                        </div>
                    </TabPanel>
                </TabPanels>
            </Tabs>
        </div>

        <!-- User Access Dialog -->
        <Dialog
            v-model:visible="displayUserDialog"
            :style="{ width: '600px' }"
            :header="currentUser.id ? 'Modificar Accesos del Usuario' : 'Registrar Nuevo Profesional'"
            :modal="true"
            class="p-fluid bg-white text-slate-800 border border-slate-200 rounded-2xl overflow-hidden shadow-2xl"
            contentClass="bg-white border-t border-slate-100 text-slate-700 p-6"
        >
            <div class="space-y-4 pt-2">
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div class="field">
                        <label for="usr-name" class="block text-xs font-semibold mb-1 text-slate-600">Nombre Completo *</label>
                        <InputText id="usr-name" v-model="currentUser.name" placeholder="Ej: Dr. Roberto Gómez" class="bg-white text-slate-800 border-slate-300 text-xs" />
                        <small class="text-red-500" v-if="submitted && !currentUser.name">Nombre requerido.</small>
                    </div>

                    <div class="field">
                        <label for="usr-email" class="block text-xs font-semibold mb-1 text-slate-600">Correo Electrónico *</label>
                        <InputText id="usr-email" v-model="currentUser.email" type="email" placeholder="roberto.gomez@salud.com" class="bg-white text-slate-800 border-slate-300 text-xs" />
                        <small class="text-red-500" v-if="submitted && !currentUser.email">Correo requerido.</small>
                    </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div class="field">
                        <label for="usr-role" class="block text-xs font-semibold mb-1 text-slate-600">Rol Clínico Asignado</label>
                        <select id="usr-role" v-model="currentUser.role" class="w-full bg-white border border-slate-300 text-slate-800 rounded-lg p-2.5 focus:border-blue-500 focus:outline-none text-xs">
                            <option v-for="r in rolesList" :key="r.value" :value="r.value">{{ r.label }}</option>
                        </select>
                    </div>

                    <div class="field">
                        <label class="block text-xs font-semibold mb-2 text-slate-600">Estado de la Cuenta</label>
                        <div class="flex items-center bg-slate-50 border border-slate-200 rounded-lg p-2.5 h-10">
                            <Checkbox id="usr-active" v-model="currentUser.active" binary class="mr-2" />
                            <label for="usr-active" class="text-xs text-slate-700 font-semibold cursor-pointer select-none">Habilitar ingreso al sistema</label>
                        </div>
                    </div>
                </div>

                <!-- IPS Checkboxes selection -->
                <div class="field">
                    <label class="block text-xs font-bold uppercase tracking-wider text-blue-600 mb-2">Restricción de Sedes (IPS Autorizadas)</label>
                    <p class="text-[10px] text-slate-400 mb-2">Seleccione las sedes a las cuales este usuario tiene permiso de ingresar y ver información.</p>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div v-for="clinic in availableClinics" :key="clinic.id" class="flex items-center bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                            <Checkbox :id="`clinic-acc-${clinic.id}`" :value="clinic.id" v-model="currentUser.allowedIPS" class="mr-2" />
                            <label :for="`clinic-acc-${clinic.id}`" class="text-xs text-slate-700 font-semibold cursor-pointer select-none">{{ clinic.name }}</label>
                        </div>
                    </div>
                </div>

                <!-- EPS Checkboxes selection -->
                <div class="field">
                    <label class="block text-xs font-bold uppercase tracking-wider text-blue-600 mb-2">Filtro de Aseguradoras (EPS Autorizadas)</label>
                    <p class="text-[10px] text-slate-400 mb-2">Limite las consultas del usuario para que solo pueda ver afiliados a estas aseguradoras (esencial para auditores EPS y médicos externos).</p>
                    <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <div v-for="eps in availableEps" :key="eps.id" class="flex items-center bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                            <Checkbox :id="`eps-acc-${eps.id}`" :value="eps.id" v-model="currentUser.allowedEPS" class="mr-2" />
                            <label :for="`eps-acc-${eps.id}`" class="text-xs text-slate-700 font-semibold cursor-pointer select-none text-[11px]">{{ eps.name }}</label>
                        </div>
                    </div>
                </div>
            </div>

            <template #footer>
                <div class="flex gap-3 justify-end mt-4 border-t border-slate-100 pt-4">
                    <Button label="Cancelar" icon="pi pi-times" class="p-button-text p-button-secondary text-slate-500 hover:text-slate-700 text-xs" @click="displayUserDialog = false" />
                    <Button label="Guardar Permisos" icon="pi pi-check" class="p-button bg-blue-600 hover:bg-blue-700 border-blue-600 text-white font-semibold px-4 text-xs" @click="saveUser" />
                </div>
            </template>
        </Dialog>
    </div>
</template>

<style scoped>
.text-slate-450 {
    color: #64748b;
}
.text-slate-405 {
    color: #94a3b8;
}
.text-slate-650 {
    color: #475569;
}
</style>
