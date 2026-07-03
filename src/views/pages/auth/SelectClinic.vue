<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useToast } from 'primevue/usetoast';
import { apiTenant, isDemoMode, setActiveTenant } from '@/service/api';

const router = useRouter();
const toast = useToast();

const clinics = ref([]);
const loading = ref(false);
const search = ref('');
const displayDialog = ref(false);
const submitted = ref(false);

const username = ref(localStorage.getItem('salud_username') || 'Administrador');
const roles = JSON.parse(localStorage.getItem('salud_roles') || '[]');
const isSuperAdmin = ref(roles.includes('ROLE_SUPER_ADMIN') || username.value === 'admin_demo' || username.value === 'admin');

const newClinic = ref({
    id: '',
    name: '',
    type: 'IPS',
    active: 'true',
    address: {
        line: '',
        city: '',
        district: '',
        state: 'Cundinamarca'
    }
});

const defaultMockClinics = [
    { id: 'clinica-sabana', name: 'Clínica Infantil de la Sabana', type: 'IPS', active: 'true', address: { city: 'Chía', district: 'Cundinamarca' } },
    { id: 'hospital-sanjose', name: 'Hospital Infantil de San José', type: 'IPS', active: 'true', address: { city: 'Bogotá', district: 'Distrito Capital' } },
    { id: 'eps-saludvida', name: 'EPS Salud Vida (Aseguradora)', type: 'EPS', active: 'true', address: { city: 'Medellín', district: 'Antioquia' } }
];

const fetchClinics = async () => {
    loading.value = true;
    try {
        if (isDemoMode()) {
            const local = localStorage.getItem('salud_mock_clinics');
            clinics.value = local ? JSON.parse(local) : defaultMockClinics;
            loading.value = false;
            return;
        }

        const response = await apiTenant.get('/tenants');
        if (response.data && response.data.length > 0) {
            clinics.value = response.data.map((t) => ({
                id: t.tenantId,
                name: t.name,
                type: t.tenantId.includes('eps') ? 'EPS' : 'IPS',
                active: t.active ? 'true' : 'false',
                address: { city: 'Bogotá', district: 'D.C.' }
            }));
        } else {
            clinics.value = defaultMockClinics;
        }
    } catch (error) {
        console.error('Error fetching tenants:', error);
        toast.add({ severity: 'error', summary: 'Error de Conexión', detail: 'No se pudo conectar con el servicio de gestión de clínicas. Usando lista local.', life: 4000 });
        const local = localStorage.getItem('salud_mock_clinics');
        clinics.value = local ? JSON.parse(local) : defaultMockClinics;
    } finally {
        loading.value = false;
    }
};

const handleSelectClinic = (clinic) => {
    setActiveTenant(clinic);
    toast.add({ severity: 'success', summary: 'Acceso Autorizado', detail: `Entrando a ${clinic.name}`, life: 1500 });
    setTimeout(() => {
        router.push('/');
    }, 1000);
};

const openNewClinic = () => {
    newClinic.value = {
        id: '',
        name: '',
        type: 'IPS',
        active: 'true',
        address: {
            line: '',
            city: '',
            district: '',
            state: ''
        }
    };
    submitted.value = false;
    displayDialog.value = true;
};

const hideDialog = () => {
    displayDialog.value = false;
    submitted.value = false;
};

const saveClinic = async () => {
    submitted.value = true;

    if (!newClinic.value.name.trim() || !newClinic.value.id.trim()) {
        toast.add({ severity: 'warn', summary: 'Campos requeridos', detail: 'Por favor complete el nombre e identificador.', life: 3000 });
        return;
    }

    loading.value = true;
    try {
        const slug = newClinic.value.id.toLowerCase().replace(/\s+/g, '-');

        if (isDemoMode()) {
            const currentMock = [
                ...clinics.value,
                {
                    id: slug,
                    name: newClinic.value.name,
                    type: newClinic.value.type,
                    active: 'true',
                    address: {
                        city: newClinic.value.address.city || 'Bogotá',
                        district: newClinic.value.address.district || 'Cundinamarca'
                    }
                }
            ];
            localStorage.setItem('salud_mock_clinics', JSON.stringify(currentMock));
            clinics.value = currentMock;
            toast.add({ severity: 'success', summary: 'Simulación Exitosa', detail: 'Clínica creada y esquema simulado localmente.', life: 3000 });
            displayDialog.value = false;
            return;
        }

        const fhirOrg = {
            id: slug,
            active: 'true',
            name: newClinic.value.name,
            type: newClinic.value.type,
            identifier: [{ system: 'urn:oid:2.16.840.1.113883.2.4.6.1', value: slug }],
            address: {
                use: 'work',
                line: newClinic.value.address.line || 'Dirección de prueba',
                city: newClinic.value.address.city || 'Bogotá',
                district: newClinic.value.address.district || 'D.C.',
                state: newClinic.value.address.state || 'Cundinamarca',
                postalCode: '110111'
            },
            contact: []
        };

        await apiTenant.post('/tenants', fhirOrg);
        toast.add({ severity: 'success', summary: 'Clínica Creada', detail: 'Institución aprovisionada y esquema de base de datos creado.', life: 4000 });
        displayDialog.value = false;
        fetchClinics();
    } catch (error) {
        console.error('Error saving clinic:', error);
        toast.add({
            severity: 'error',
            summary: 'Error al Crear',
            detail: error.response?.data?.message || 'Error al conectar con el backend para crear clínica.',
            life: 5000
        });
    } finally {
        loading.value = false;
    }
};

const logout = () => {
    localStorage.removeItem('salud_token');
    localStorage.removeItem('salud_demo_mode');
    localStorage.removeItem('salud_username');
    localStorage.removeItem('salud_roles');
    localStorage.removeItem('salud_active_tenant');
    router.push('/auth/login');
};

onMounted(() => {
    fetchClinics();
});
</script>

<template>
    <Toast />

    <div class="bg-slate-50 min-h-screen text-slate-800 flex flex-col font-sans p-6">
        <!-- Header -->
        <header class="flex justify-between items-center max-w-6xl w-full mx-auto py-5 border-b border-slate-200">
            <div class="flex items-center gap-3">
                <div class="w-10 h-10 bg-blue-600/10 border border-blue-500/20 rounded-xl flex items-center justify-center text-blue-600">
                    <i class="pi pi-heart-fill text-xl"></i>
                </div>
                <div>
                    <h1 class="text-xl font-bold tracking-tight text-slate-900">Project Salud</h1>
                    <p class="text-blue-600 text-xs font-bold uppercase tracking-wider">Consola de Administración</p>
                </div>
            </div>

            <div class="flex items-center gap-4">
                <div class="text-right hidden sm:block">
                    <p class="text-[11px] text-slate-400 font-semibold uppercase">Usuario Conectado</p>
                    <p class="text-sm font-bold text-slate-700">{{ username }}</p>
                </div>
                <Button icon="pi pi-sign-out" class="p-button-rounded p-button-text p-button-plain text-slate-500 hover:text-blue-600 transition-colors" @click="logout" v-tooltip.bottom="'Cerrar Sesión'" />
            </div>
        </header>

        <!-- Main Workspace -->
        <main class="flex-grow max-w-6xl w-full mx-auto flex flex-col justify-center py-12">
            <div class="text-center mb-10">
                <span class="bg-blue-500/10 text-blue-600 border border-blue-500/20 px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider">Paso Intermedio</span>
                <h2 class="text-3xl sm:text-4xl font-extrabold text-slate-900 mt-3 tracking-tight">Selección de Entidad Clínica</h2>
                <p class="text-slate-500 max-w-xl mx-auto mt-2 text-sm sm:text-base">Por favor selecciona la clínica o aseguradora a la que deseas ingresar para acceder a los datos clínicos y registros de pacientes.</p>
            </div>

            <!-- Search and Action bar -->
            <div class="flex flex-col sm:flex-row gap-4 justify-between items-center mb-8">
                <div class="w-full sm:w-96 p-inputgroup">
                    <span class="p-inputgroup-addon bg-slate-100 border-slate-200 text-slate-400">
                        <i class="pi pi-search"></i>
                    </span>
                    <InputText v-model="search" placeholder="Buscar clínica..." class="bg-white border-slate-350 text-slate-800 placeholder-slate-400 w-full focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
                </div>

                <Button
                    v-if="isSuperAdmin"
                    label="Registrar Nueva Clínica"
                    icon="pi pi-plus"
                    class="p-button bg-blue-600 hover:bg-blue-700 border-blue-600 text-white w-full sm:w-auto font-semibold px-5 py-3 rounded-xl transition-all shadow-md shadow-blue-500/15"
                    @click="openNewClinic"
                />
            </div>

            <!-- Clinics Grid -->
            <div v-if="loading" class="flex flex-col items-center justify-center py-20 gap-3">
                <ProgressSpinner style="width: 50px; height: 50px" strokeWidth="4" />
                <p class="text-slate-500 text-sm">Consultando listado de Tenants...</p>
            </div>

            <div v-else>
                <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <div
                        v-for="clinic in clinics.filter((c) => c.name.toLowerCase().includes(search.toLowerCase()))"
                        :key="clinic.id"
                        @click="handleSelectClinic(clinic)"
                        class="bg-white hover:bg-slate-50/50 border border-slate-200 hover:border-blue-500 rounded-2xl p-6 cursor-pointer transition-all hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-200 group flex flex-col justify-between min-h-[190px]"
                    >
                        <div>
                            <div class="flex justify-between items-start mb-4">
                                <div class="w-12 h-12 rounded-xl flex items-center justify-center transition-colors bg-blue-500/10 border border-blue-500/20 text-blue-600">
                                    <i :class="clinic.type === 'EPS' ? 'pi pi-shield' : 'pi pi-building'"></i>
                                </div>
                                <span class="text-xs px-2.5 py-1 rounded-full font-bold uppercase tracking-wider" :class="clinic.type === 'EPS' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-700'">
                                    {{ clinic.type }}
                                </span>
                            </div>

                            <h3 class="text-lg font-bold text-slate-800 group-hover:text-blue-600 transition-colors line-clamp-2">{{ clinic.name }}</h3>
                            <p class="text-xs text-slate-400 font-mono mt-1">ID (Tenant): {{ clinic.id }}</p>
                        </div>

                        <div class="flex items-center justify-between mt-6 pt-4 border-t border-slate-100">
                            <span class="text-xs text-slate-500 flex items-center gap-1">
                                <i class="pi pi-map-marker text-slate-400"></i>
                                {{ clinic.address.city }}, {{ clinic.address.district }}
                            </span>
                            <span class="text-xs font-semibold text-blue-600 group-hover:translate-x-1 transition-all flex items-center gap-1"> Ingresar <i class="pi pi-arrow-right text-[10px]"></i> </span>
                        </div>
                    </div>
                </div>

                <div v-if="clinics.filter((c) => c.name.toLowerCase().includes(search.toLowerCase())).length === 0" class="text-center py-20 bg-white border border-dashed border-slate-200 rounded-2xl">
                    <i class="pi pi-info-circle text-slate-450 text-3xl mb-3"></i>
                    <p class="text-slate-500">No se encontraron instituciones con ese criterio.</p>
                </div>
            </div>
        </main>

        <!-- New Clinic Dialog -->
        <Dialog
            v-model:visible="displayDialog"
            :style="{ width: '500px' }"
            header="Registrar Nueva Institución"
            :modal="true"
            class="p-fluid bg-white text-slate-800 border border-slate-200 rounded-2xl overflow-hidden shadow-2xl"
            contentClass="bg-white border-t border-slate-100 text-slate-700 p-6"
        >
            <div class="space-y-4 pt-2">
                <div class="field">
                    <label for="name" class="block text-sm font-semibold mb-1 text-slate-600">Nombre de la Clínica / EPS</label>
                    <InputText id="name" v-model.trim="newClinic.name" required="true" autofocus placeholder="Ej: Clínica Santa Fe" class="bg-white border-slate-300 text-slate-800" />
                    <small class="text-red-500" v-if="submitted && !newClinic.name">El nombre es requerido.</small>
                </div>

                <div class="field">
                    <label for="clinic-id" class="block text-sm font-semibold mb-1 text-slate-600">Tenant ID / Slug (Identificador en base de datos)</label>
                    <InputText id="clinic-id" v-model.trim="newClinic.id" required="true" placeholder="Ej: clinica-santafe" class="bg-white border-slate-300 text-slate-800" />
                    <small class="text-slate-400 text-xs mt-1 block">Solo minúsculas, números y guiones. Crea el esquema SQL físico del Tenant.</small>
                    <small class="text-red-500" v-if="submitted && !newClinic.id">El ID del Tenant es obligatorio.</small>
                </div>

                <div class="field">
                    <label class="block text-sm font-semibold mb-2 text-slate-600">Tipo de Institución</label>
                    <div class="grid grid-cols-2 gap-4">
                        <div class="flex items-center bg-slate-50 p-3 rounded-xl border border-slate-200 cursor-pointer">
                            <RadioButton id="type-ips" name="type" value="IPS" v-model="newClinic.type" class="mr-2" />
                            <label for="type-ips" class="cursor-pointer text-slate-700 font-medium">IPS (Clínica / Hospital)</label>
                        </div>
                        <div class="flex items-center bg-slate-50 p-3 rounded-xl border border-slate-200 cursor-pointer">
                            <RadioButton id="type-eps" name="type" value="EPS" v-model="newClinic.type" class="mr-2" />
                            <label for="type-eps" class="cursor-pointer text-slate-700 font-medium">EPS (Aseguradora)</label>
                        </div>
                    </div>
                </div>

                <div class="border-t border-slate-100 pt-3 my-4">
                    <span class="text-xs text-blue-600 font-bold uppercase tracking-wider">Dirección Física (FHIR Address)</span>
                </div>

                <div class="grid grid-cols-2 gap-4">
                    <div class="field col-span-2">
                        <label for="addr-line" class="block text-sm font-semibold mb-1 text-slate-500">Dirección</label>
                        <InputText id="addr-line" v-model="newClinic.address.line" placeholder="Ej: Calle 100 #15-30" class="bg-white border-slate-300 text-slate-800" />
                    </div>
                    <div class="field">
                        <label for="addr-city" class="block text-sm font-semibold mb-1 text-slate-500">Ciudad</label>
                        <InputText id="addr-city" v-model="newClinic.address.city" placeholder="Ej: Bogotá" class="bg-slate-50/50 border-slate-300 text-slate-800" />
                    </div>
                    <div class="field">
                        <label for="addr-district" class="block text-sm font-semibold mb-1 text-slate-500">Departamento</label>
                        <InputText id="addr-district" v-model="newClinic.address.district" placeholder="Ej: Cundinamarca" class="bg-slate-50/50 border-slate-300 text-slate-800" />
                    </div>
                </div>
            </div>

            <template #footer>
                <div class="flex gap-3 justify-end mt-4 border-t border-slate-100 pt-4">
                    <Button label="Cancelar" icon="pi pi-times" class="p-button-text p-button-secondary text-slate-500 hover:text-slate-700" @click="hideDialog" />
                    <Button label="Aprovisionar Esquema" icon="pi pi-cog" class="p-button bg-blue-600 hover:bg-blue-700 border-blue-600 text-white font-semibold px-4" @click="saveClinic" :loading="loading" />
                </div>
            </template>
        </Dialog>
    </div>
</template>

<style>
/* Personalización de los diálogos PrimeVue en modo claro */
.p-dialog {
    border-radius: 16px !important;
}
.p-dialog-header {
    background-color: #ffffff !important;
    color: #0f172a !important;
    border-bottom: 1px solid #f1f5f9 !important;
    padding: 1.5rem !important;
}
.p-dialog-content {
    background-color: #ffffff !important;
    color: #475569 !important;
    padding: 1.5rem !important;
}
.p-dialog-footer {
    background-color: #ffffff !important;
    border-top: 1px solid #f1f5f9 !important;
    padding: 1rem 1.5rem !important;
}
.p-inputgroup-addon {
    border-color: #cbd5e1 !important;
}
.p-inputtext {
    border-color: #cbd5e1 !important;
}
.p-inputtext:focus {
    border-color: #2563eb !important;
    box-shadow: 0 0 0 1px #2563eb !important;
}
</style>
