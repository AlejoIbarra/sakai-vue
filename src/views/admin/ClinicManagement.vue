<script setup>
import { ref, onMounted } from 'vue';
import { useToast } from 'primevue/usetoast';
import { apiTenant } from '@/service/api';

const toast = useToast();
const clinics = ref([]);
const clinicDialog = ref(false);
const loading = ref(false);
const submitted = ref(false);

const clinic = ref({
    name: '',
    id: '',
    type: 'IPS',
    address: { line: '', city: '', district: '' }
});

const fetchClinics = async () => {
    loading.value = true;
    try {
        const response = await apiTenant.get('/tenants');
        clinics.value = response.data.map((t) => ({
            id: t.tenantId,
            name: t.name,
            type: t.tenantId.includes('eps') ? 'EPS' : 'IPS',
            active: t.active ? 'true' : 'false'
        }));
    } catch (error) {
        console.error('Error fetching clinics:', error);
        toast.add({ severity: 'error', summary: 'Error de Carga', detail: 'No se pudieron cargar las clínicas del backend.', life: 3000 });
    } finally {
        loading.value = false;
    }
};

const openNew = () => {
    clinic.value = {
        name: '',
        id: '',
        type: 'IPS',
        address: { line: '', city: '', district: '' }
    };
    submitted.value = false;
    clinicDialog.value = true;
};

const hideDialog = () => {
    clinicDialog.value = false;
    submitted.value = false;
};

const saveClinic = async () => {
    submitted.value = true;

    if (!clinic.value.name.trim() || !clinic.value.id.trim()) {
        toast.add({ severity: 'warn', summary: 'Campos incompletos', detail: 'El nombre y el ID son requeridos.', life: 3000 });
        return;
    }

    loading.value = true;
    try {
        const slug = clinic.value.id.toLowerCase().replace(/\s+/g, '-');
        const fhirOrg = {
            id: slug,
            active: 'true',
            name: clinic.value.name,
            type: clinic.value.type,
            identifier: [{ system: 'urn:oid:2.16.840.1.113883.2.4.6.1', value: slug }],
            address: {
                use: 'work',
                line: clinic.value.address.line || 'Dirección de prueba',
                city: clinic.value.address.city || 'Bogotá',
                district: clinic.value.address.district || 'Cundinamarca',
                state: 'Cundinamarca',
                postalCode: '110111'
            }
        };

        await apiTenant.post('/tenants', fhirOrg);
        toast.add({ severity: 'success', summary: 'Institución Creada', detail: 'Esquema de base de datos aprovisionado correctamente.', life: 4000 });
        clinicDialog.value = false;
        await fetchClinics();
    } catch (error) {
        console.error('Error saving clinic:', error);
        toast.add({ severity: 'error', summary: 'Error al Guardar', detail: error.response?.data?.message || 'Error al conectar con el servidor', life: 4000 });
    } finally {
        loading.value = false;
    }
};

onMounted(() => {
    fetchClinics();
});
</script>

<template>
    <Toast />

    <div class="card bg-white border border-slate-200 p-6 rounded-2xl shadow-sm">
        <Toolbar class="mb-4 bg-slate-50 border-none p-0 flex flex-col sm:flex-row gap-4 justify-between">
            <template #start>
                <div class="flex items-center gap-3">
                    <div class="w-9 h-9 bg-blue-600/10 border border-blue-500/20 rounded-xl flex items-center justify-center text-blue-600">
                        <i class="pi pi-building text-lg"></i>
                    </div>
                    <div>
                        <h4 class="font-extrabold text-slate-800 text-base m-0">Gestión de Clínicas / Tenants</h4>
                        <p class="text-xs text-slate-500 mt-0.5">Administre las bases de datos y la configuración multitenant del ecosistema clínico.</p>
                    </div>
                </div>
            </template>
            <template #end>
                <Button label="Nueva Clínica" icon="pi pi-plus" class="p-button bg-blue-600 hover:bg-blue-700 border-blue-600 font-semibold px-4 py-2.5 rounded-xl text-white text-sm shadow-sm" @click="openNew" />
            </template>
        </Toolbar>

        <DataTable
            :value="clinics"
            dataKey="id"
            :paginator="true"
            :rows="10"
            :loading="loading"
            class="p-datatable-sm"
            paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink CurrentPageReport RowsPerPageDropdown"
            currentPageReportTemplate="Mostrando {first} a {last} de {totalRecords} clínicas"
            responsiveLayout="scroll"
        >
            <template #empty>
                <div class="text-center py-10">
                    <i class="pi pi-building text-slate-350 text-3xl mb-3"></i>
                    <p class="text-slate-500 text-sm">No se encontraron clínicas registradas en el backend.</p>
                </div>
            </template>

            <Column field="id" header="ID (Tenant)" :sortable="true" class="font-bold text-slate-700"></Column>
            <Column field="name" header="Nombre de la Institución" :sortable="true"></Column>
            <Column field="type" header="Tipo" :sortable="true">
                <template #body="slotProps">
                    <span class="text-xs font-semibold px-2 py-1 rounded" :class="slotProps.data.type === 'EPS' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-750'">
                        {{ slotProps.data.type }}
                    </span>
                </template>
            </Column>
            <Column field="active" header="Estado" :sortable="true">
                <template #body="slotProps">
                    <Tag :severity="slotProps.data.active === 'true' ? 'success' : 'danger'" :value="slotProps.data.active === 'true' ? 'ACTIVO' : 'INACTIVO'" />
                </template>
            </Column>
        </DataTable>

        <!-- New Clinic Dialog -->
        <Dialog
            v-model:visible="clinicDialog"
            :style="{ width: '500px' }"
            header="Registrar Nueva Institución"
            :modal="true"
            class="p-fluid bg-white text-slate-800 border border-slate-200 rounded-2xl overflow-hidden shadow-2xl"
            contentClass="bg-white border-t border-slate-100 text-slate-700 p-6"
        >
            <div class="space-y-4 pt-2">
                <div class="field">
                    <label for="name" class="block text-sm font-semibold mb-1 text-slate-600">Nombre de la Clínica / EPS</label>
                    <InputText id="name" v-model.trim="clinic.name" required="true" autofocus placeholder="Ej: Clínica Santa Fe" class="bg-white border-slate-300 text-slate-800" />
                    <small class="text-red-500" v-if="submitted && !clinic.name">El nombre es obligatorio.</small>
                </div>

                <div class="field">
                    <label for="clinic-id" class="block text-sm font-semibold mb-1 text-slate-600">Tenant ID / Slug (Identificador)</label>
                    <InputText id="clinic-id" v-model.trim="clinic.id" required="true" placeholder="Ej: clinica-santafe" class="bg-white border-slate-300 text-slate-800" />
                    <small class="text-slate-400 text-xs mt-1 block">Solo minúsculas, números y guiones. Crea el esquema SQL físico del Tenant.</small>
                    <small class="text-red-500" v-if="submitted && !clinic.id">El ID del Tenant es obligatorio.</small>
                </div>

                <div class="field">
                    <label class="block text-sm font-semibold mb-2 text-slate-600">Tipo de Institución</label>
                    <div class="grid grid-cols-2 gap-4">
                        <div class="flex items-center bg-slate-50 p-3 rounded-xl border border-slate-200 cursor-pointer">
                            <RadioButton id="type-ips" name="type" value="IPS" v-model="clinic.type" class="mr-2" />
                            <label for="type-ips" class="cursor-pointer text-slate-700 font-medium">IPS (Clínica / Hospital)</label>
                        </div>
                        <div class="flex items-center bg-slate-50 p-3 rounded-xl border border-slate-200 cursor-pointer">
                            <RadioButton id="type-eps" name="type" value="EPS" v-model="clinic.type" class="mr-2" />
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
                        <InputText id="addr-line" v-model="clinic.address.line" placeholder="Ej: Calle 100 #15-30" class="bg-white border-slate-300 text-slate-800" />
                    </div>
                    <div class="field">
                        <label for="addr-city" class="block text-sm font-semibold mb-1 text-slate-500">Ciudad</label>
                        <InputText id="addr-city" v-model="clinic.address.city" placeholder="Ej: Bogotá" class="bg-slate-50/50 border-slate-300 text-slate-800" />
                    </div>
                    <div class="field">
                        <label for="addr-district" class="block text-sm font-semibold mb-1 text-slate-500">Departamento</label>
                        <InputText id="addr-district" v-model="clinic.address.district" placeholder="Ej: Cundinamarca" class="bg-slate-50/50 border-slate-300 text-slate-800" />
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
.text-slate-750 {
    color: #334155;
}
</style>
