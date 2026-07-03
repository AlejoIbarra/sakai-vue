<script setup>
import { ref, onMounted } from 'vue';
import { useToast } from 'primevue/usetoast';
import { apiClinical, isDemoMode } from '@/service/api';

const toast = useToast();
const patients = ref([]);
const loading = ref(false);
const patientDialog = ref(false);
const submitted = ref(false);
const globalFilter = ref('');

const genders = [
    { label: 'Masculino', value: 'MALE' },
    { label: 'Femenino', value: 'FEMALE' },
    { label: 'Otro', value: 'OTHER' }
];

const regimes = [
    { label: 'Contributivo', value: 'Contributivo' },
    { label: 'Subsidiado', value: 'Subsidiado' },
    { label: 'Particular', value: 'Particular' },
    { label: 'Especial', value: 'Especial' }
];

const epsList = [
    { name: 'SURA', id: 'sura' },
    { name: 'Sanitas', id: 'sanitas' },
    { name: 'Compensar', id: 'compensar' },
    { name: 'Nueva EPS', id: 'nueva-eps' },
    { name: 'Coosalud', id: 'coosalud' },
    { name: 'Salud Total', id: 'salud-total' }
];

const patient = ref({
    identifier: '',
    firstName: '',
    lastName: '',
    gender: 'MALE',
    birthDate: '',
    email: '',
    phone: '',
    epsId: 'sura',
    regime: 'Contributivo'
});

const defaultMockPatients = [
    { id: '1', identifier: '1020304050', firstName: 'Juan Camilo', lastName: 'Pérez Silva', gender: 'MALE', birthDate: '1985-05-12', email: 'juan.perez@email.com', phone: '3102224455', epsId: 'sura', regime: 'Contributivo' },
    { id: '2', identifier: '52304050', firstName: 'María Constanza', lastName: 'Gómez Restrepo', gender: 'FEMALE', birthDate: '1978-09-24', email: 'maria.gomez@email.com', phone: '3156667788', epsId: 'sanitas', regime: 'Contributivo' },
    { id: '3', identifier: '1002340987', firstName: 'Luis Fernando', lastName: 'Bermúdez Castro', gender: 'MALE', birthDate: '2005-11-02', email: 'luis.bermudez@email.com', phone: '3209990011', epsId: 'nueva-eps', regime: 'Subsidiado' },
    { id: '4', identifier: '32456789', firstName: 'Diana Patricia', lastName: 'Ordoñez Torres', gender: 'FEMALE', birthDate: '1992-03-15', email: 'diana.ordonez@email.com', phone: '3005556677', epsId: 'compensar', regime: 'Particular' }
];

const fetchPatients = async () => {
    loading.value = true;
    try {
        if (isDemoMode()) {
            const local = localStorage.getItem('salud_mock_patients');
            patients.value = local ? JSON.parse(local) : defaultMockPatients;
            loading.value = false;
            return;
        }

        const response = await apiClinical.get('/patients');
        patients.value = response.data;
    } catch (error) {
        console.error('Error fetching patients:', error);
        toast.add({ severity: 'error', summary: 'Error de Red', detail: 'No se pudo cargar el listado de pacientes del backend. Cargando local.', life: 4000 });

        const local = localStorage.getItem('salud_mock_patients');
        patients.value = local ? JSON.parse(local) : defaultMockPatients;
    } finally {
        loading.value = false;
    }
};

const openNew = () => {
    patient.value = {
        identifier: '',
        firstName: '',
        lastName: '',
        gender: 'MALE',
        birthDate: '',
        email: '',
        phone: '',
        epsId: 'sura',
        regime: 'Contributivo'
    };
    submitted.value = false;
    patientDialog.value = true;
};

const hideDialog = () => {
    patientDialog.value = false;
    submitted.value = false;
};

const savePatient = async () => {
    submitted.value = true;

    // Validación simple
    if (!patient.value.identifier.trim() || !patient.value.firstName.trim() || !patient.value.lastName.trim() || !patient.value.birthDate) {
        toast.add({ severity: 'warn', summary: 'Campos Obligatorios', detail: 'Por favor complete Identificación, Nombres, Apellidos y Fecha de Nacimiento.', life: 3000 });
        return;
    }

    loading.value = true;
    try {
        if (isDemoMode()) {
            const currentMock = [
                ...patients.value,
                {
                    id: Math.random().toString(),
                    ...patient.value
                }
            ];
            localStorage.setItem('salud_mock_patients', JSON.stringify(currentMock));
            patients.value = currentMock;
            toast.add({ severity: 'success', summary: 'Simulación Completada', detail: 'Paciente registrado localmente en modo demo.', life: 3000 });
            patientDialog.value = false;
            return;
        }

        await apiClinical.post('/patients', patient.value);
        toast.add({ severity: 'success', summary: 'Registro Exitoso', detail: 'El paciente ha sido registrado en el servicio clínico (FHIR).', life: 3000 });
        patientDialog.value = false;
        fetchPatients();
    } catch (error) {
        console.error('Error saving patient:', error);
        toast.add({
            severity: 'error',
            summary: 'Error al Registrar',
            detail: error.response?.data?.message || 'Error al conectar con clinical-service.',
            life: 4000
        });
    } finally {
        loading.value = false;
    }
};

const getEpsName = (epsId) => {
    const found = epsList.find((e) => e.id === epsId);
    return found ? found.name : epsId.toUpperCase();
};

onMounted(() => {
    fetchPatients();
});
</script>

<template>
    <Toast />

    <div class="card bg-white border border-slate-200 p-6 rounded-2xl shadow-sm">
        <Toolbar class="mb-4 bg-slate-50 border-none p-0 flex flex-col sm:flex-row gap-4 justify-between">
            <template #start>
                <div class="flex items-center gap-4">
                    <span class="p-input-icon-left w-full sm:w-80 p-inputgroup">
                        <span class="p-inputgroup-addon bg-slate-100 border-slate-300 text-slate-400">
                            <i class="pi pi-search"></i>
                        </span>
                        <InputText v-model="globalFilter" placeholder="Buscar paciente por cédula o nombre..." class="w-full bg-transparent text-sm focus:outline-none text-slate-800 border-slate-300 focus:border-blue-500" />
                    </span>
                </div>
            </template>

            <template #end>
                <Button label="Registrar Paciente" icon="pi pi-plus" class="p-button bg-blue-600 hover:bg-blue-700 border-blue-600 font-semibold px-4 py-2.5 rounded-xl text-white text-sm shadow-sm" @click="openNew" />
            </template>
        </Toolbar>

        <DataTable
            :value="patients.filter((p) => p.firstName.toLowerCase().includes(globalFilter.toLowerCase()) || p.lastName.toLowerCase().includes(globalFilter.toLowerCase()) || p.identifier.includes(globalFilter))"
            dataKey="id"
            :paginator="true"
            :rows="10"
            :loading="loading"
            class="p-datatable-sm"
            paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink CurrentPageReport RowsPerPageDropdown"
            currentPageReportTemplate="Mostrando {first} a {last} de {totalRecords} pacientes"
            responsiveLayout="scroll"
        >
            <template #empty>
                <div class="text-center py-10">
                    <i class="pi pi-users text-slate-350 text-3xl mb-3"></i>
                    <p class="text-slate-500 text-sm">No se encontraron pacientes registrados.</p>
                </div>
            </template>

            <Column field="identifier" header="Identificación (ID)" :sortable="true" class="font-bold text-slate-700"></Column>

            <Column field="name" header="Nombre Completo" :sortable="true">
                <template #body="slotProps"> {{ slotProps.data.firstName }} {{ slotProps.data.lastName }} </template>
            </Column>

            <Column field="gender" header="Género" :sortable="true">
                <template #body="slotProps">
                    <Tag
                        :severity="slotProps.data.gender === 'MALE' ? 'info' : slotProps.data.gender === 'FEMALE' ? 'success' : 'warning'"
                        :value="slotProps.data.gender === 'MALE' ? 'Masculino' : slotProps.data.gender === 'FEMALE' ? 'Femenino' : 'Otro'"
                    />
                </template>
            </Column>

            <Column field="birthDate" header="F. Nacimiento" :sortable="true"></Column>
            <Column field="phone" header="Teléfono"></Column>
            <Column field="email" header="Correo Electrónico"></Column>

            <Column field="epsId" header="EPS" :sortable="true">
                <template #body="slotProps">
                    <span class="font-extrabold text-xs uppercase bg-slate-100 text-slate-600 px-2 py-1 rounded">
                        {{ getEpsName(slotProps.data.epsId) }}
                    </span>
                </template>
            </Column>

            <Column field="regime" header="Régimen" :sortable="true">
                <template #body="slotProps">
                    <span class="text-xs font-semibold px-2 py-1 rounded" :class="slotProps.data.regime === 'Contributivo' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-600'">
                        {{ slotProps.data.regime }}
                    </span>
                </template>
            </Column>
        </DataTable>

        <!-- New Patient Dialog -->
        <Dialog
            v-model:visible="patientDialog"
            :style="{ width: '550px' }"
            header="Registrar Paciente (Estándar FHIR)"
            :modal="true"
            class="p-fluid bg-white border border-slate-200 text-slate-800 rounded-2xl overflow-hidden shadow-2xl"
            contentClass="bg-white border-t border-slate-100 p-6"
        >
            <div class="space-y-4 pt-2">
                <div class="grid grid-cols-2 gap-4">
                    <div class="field">
                        <label for="identifier" class="block text-sm font-semibold mb-1 text-slate-650">Documento Identidad *</label>
                        <InputText id="identifier" v-model.trim="patient.identifier" required="true" placeholder="Ej: 10203040" class="bg-transparent text-slate-800 border-slate-300" />
                        <small class="text-red-500" v-if="submitted && !patient.identifier">Requerido.</small>
                    </div>

                    <div class="field">
                        <label for="birthDate" class="block text-sm font-semibold mb-1 text-slate-650">Fecha de Nacimiento *</label>
                        <input id="birthDate" type="date" v-model="patient.birthDate" required="true" class="w-full bg-transparent border border-slate-300 text-slate-800 rounded-lg p-2 focus:border-blue-500 focus:outline-none" />
                        <small class="text-red-500" v-if="submitted && !patient.birthDate">Requerido.</small>
                    </div>
                </div>

                <div class="grid grid-cols-2 gap-4">
                    <div class="field">
                        <label for="firstName" class="block text-sm font-semibold mb-1 text-slate-650">Nombres *</label>
                        <InputText id="firstName" v-model.trim="patient.firstName" required="true" placeholder="Ej: Juan Camilo" class="bg-transparent text-slate-800 border-slate-300" />
                        <small class="text-red-500" v-if="submitted && !patient.firstName">Requerido.</small>
                    </div>

                    <div class="field">
                        <label for="lastName" class="block text-sm font-semibold mb-1 text-slate-650">Apellidos *</label>
                        <InputText id="lastName" v-model.trim="patient.lastName" required="true" placeholder="Ej: Pérez Gómez" class="bg-transparent text-slate-800 border-slate-300" />
                        <small class="text-red-500" v-if="submitted && !patient.lastName">Requerido.</small>
                    </div>
                </div>

                <div class="grid grid-cols-2 gap-4">
                    <div class="field">
                        <label for="gender" class="block text-sm font-semibold mb-1 text-slate-655">Género Administrativo</label>
                        <select id="gender" v-model="patient.gender" class="w-full bg-white border border-slate-300 text-slate-800 rounded-lg p-2.5 focus:border-blue-500 focus:outline-none">
                            <option v-for="g in genders" :key="g.value" :value="g.value">{{ g.label }}</option>
                        </select>
                    </div>

                    <div class="field">
                        <label for="phone" class="block text-sm font-semibold mb-1 text-slate-655">Teléfono de Contacto</label>
                        <InputText id="phone" v-model.trim="patient.phone" placeholder="Ej: 3102224455" class="bg-transparent text-slate-800 border-slate-300" />
                    </div>
                </div>

                <div class="field">
                    <label for="email" class="block text-sm font-semibold mb-1 text-slate-655">Correo Electrónico</label>
                    <InputText id="email" type="email" v-model.trim="patient.email" placeholder="Ej: juan.perez@email.com" class="bg-transparent text-slate-800 border-slate-300" />
                </div>

                <div class="border-t border-slate-100 pt-3 my-4">
                    <span class="text-xs text-blue-600 font-bold uppercase tracking-wider">Aseguramiento (Entidad y Régimen)</span>
                </div>

                <div class="grid grid-cols-2 gap-4">
                    <div class="field">
                        <label for="eps" class="block text-sm font-semibold mb-1 text-slate-655">Entidad Promotora (EPS)</label>
                        <select id="eps" v-model="patient.epsId" class="w-full bg-white border border-slate-300 text-slate-800 rounded-lg p-2.5 focus:border-blue-500 focus:outline-none">
                            <option v-for="eps in epsList" :key="eps.id" :value="eps.id">{{ eps.name }}</option>
                        </select>
                    </div>

                    <div class="field">
                        <label for="regime" class="block text-sm font-semibold mb-1 text-slate-655">Régimen de Afiliación</label>
                        <select id="regime" v-model="patient.regime" class="w-full bg-white border border-slate-300 text-slate-800 rounded-lg p-2.5 focus:border-blue-500 focus:outline-none">
                            <option v-for="r in regimes" :key="r.value" :value="r.value">{{ r.label }}</option>
                        </select>
                    </div>
                </div>
            </div>

            <template #footer>
                <div class="flex gap-3 justify-end mt-6 border-t border-slate-100 pt-4">
                    <Button label="Cancelar" icon="pi pi-times" class="p-button-text p-button-secondary text-slate-500 hover:text-slate-700" @click="hideDialog" />
                    <Button label="Registrar Paciente" icon="pi pi-check" class="p-button bg-blue-600 hover:bg-blue-700 border-blue-600 text-white font-semibold px-4" @click="savePatient" :loading="loading" />
                </div>
            </template>
        </Dialog>
    </div>
</template>

<style>
/* Ajuste de estilos del DataTable en modo claro */
.p-datatable-thead > tr > th {
    background-color: #f8fafc !important;
    color: #334155 !important;
    border-color: #cbd5e1 !important;
    font-weight: 700 !important;
}
.p-datatable-tbody > tr {
    background-color: transparent !important;
    color: #334155 !important;
}
.p-datatable-tbody > tr:hover {
    background-color: #f1f5f9 !important;
}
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
.text-slate-655 {
    color: #475569;
}
.text-slate-655 {
    color: #475569;
}
</style>
