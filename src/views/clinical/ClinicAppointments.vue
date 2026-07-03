<script setup>
import { ref, onMounted, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useToast } from 'primevue/usetoast';
import { getActiveTenant, getStaffByClinic } from '@/service/api';

const router = useRouter();
const toast = useToast();
const activeTenant = ref(getActiveTenant());
const clinicId = activeTenant.value ? activeTenant.value.id : 'demo';

const appointments = ref([]);
const loading = ref(false);
const globalFilter = ref('');

const publicBookingUrl = ref('');

const defaultMockAppointments = computed(() => {
    const clinicStaff = getStaffByClinic(clinicId);
    const list = [];
    if (clinicStaff.length > 0) {
        const firstDoc = clinicStaff[0];
        list.push({
            id: 'app-1',
            patientId: '1020304050',
            patientName: 'Juan Camilo Pérez Silva',
            doctorId: firstDoc.id,
            doctorName: firstDoc.name,
            specialty: firstDoc.specialty || 'Medicina General',
            dateTime: '2026-06-15T09:00:00Z',
            status: 'PROGRAMADA'
        });
        if (clinicStaff.length > 1) {
            const secondDoc = clinicStaff[1];
            list.push({
                id: 'app-2',
                patientId: '52304050',
                patientName: 'María Constanza Gómez Restrepo',
                doctorId: secondDoc.id,
                doctorName: secondDoc.name,
                specialty: secondDoc.specialty || 'Enfermería General',
                dateTime: '2026-06-15T14:30:00Z',
                status: 'PROGRAMADA'
            });
        }
    }
    return list;
});

const loadAppointments = () => {
    const key = `salud_appointments_${clinicId}`;
    const local = localStorage.getItem(key);
    if (local) {
        appointments.value = JSON.parse(local);
    } else {
        localStorage.setItem(key, JSON.stringify(defaultMockAppointments.value));
        appointments.value = defaultMockAppointments.value;
    }
};

const copyBookingUrl = () => {
    navigator.clipboard.writeText(publicBookingUrl.value);
    toast.add({
        severity: 'success',
        summary: 'Enlace Copiado',
        detail: 'La URL única de agendamiento para esta clínica fue copiada al portapapeles.',
        life: 3000
    });
};

const cancelAppointment = (id) => {
    const key = `salud_appointments_${clinicId}`;
    const index = appointments.value.findIndex((a) => a.id === id);
    if (index !== -1) {
        appointments.value[index].status = 'CANCELADA';
        localStorage.setItem(key, JSON.stringify(appointments.value));
        toast.add({ severity: 'warn', summary: 'Cita Cancelada', detail: 'La cita ha sido marcada como cancelada.', life: 3000 });
    }
};

const attendAppointment = (app) => {
    const key = `salud_appointments_${clinicId}`;
    const index = appointments.value.findIndex((a) => a.id === app.id);
    if (index !== -1) {
        appointments.value[index].status = 'ATENDIDA';
        localStorage.setItem(key, JSON.stringify(appointments.value));
    }

    // Guardar ID del paciente para preselección en Historias Clínicas
    localStorage.setItem('salud_preselect_patient_id', app.patientId);
    toast.add({ severity: 'info', summary: 'Abriendo Ficha', detail: `Abriendo historia de ${app.patientName}...`, life: 1500 });

    setTimeout(() => {
        router.push('/clinical/records');
    }, 800);
};

const formatDate = (isoString) => {
    const d = new Date(isoString);
    return d.toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' });
};

const formatTime = (isoString) => {
    const d = new Date(isoString);
    return d.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit', hour12: true });
};

onMounted(() => {
    loadAppointments();
    const origin = window.location.origin;
    publicBookingUrl.value = `${origin}/booking/${clinicId}`;
});
</script>

<template>
    <Toast />

    <div class="grid grid-cols-12 gap-6">
        <!-- Booking Link Widget (Blue Banner) -->
        <div class="col-span-12">
            <div class="bg-white border border-slate-200 p-6 rounded-2xl shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
                <div class="flex items-start gap-4">
                    <div class="w-12 h-12 rounded-xl bg-blue-600/10 border border-blue-500/20 text-blue-600 flex items-center justify-center shrink-0">
                        <i class="pi pi-link text-xl"></i>
                    </div>
                    <div>
                        <h4 class="font-extrabold text-slate-800 text-sm m-0">URL Única de Agendamiento Público</h4>
                        <p class="text-xs text-slate-400 mt-1 max-w-xl">
                            Entregue este enlace a sus pacientes. Les permitirá programar citas de forma directa desde internet sin credenciales. Las citas se registrarán instantáneamente en esta agenda.
                        </p>
                    </div>
                </div>

                <div class="w-full md:w-auto flex flex-col sm:flex-row gap-3 items-stretch">
                    <div class="p-inputgroup bg-slate-50 border border-slate-200 rounded-xl overflow-hidden px-3 py-1 flex items-center">
                        <span class="text-xs font-mono text-slate-500 truncate max-w-[200px] sm:max-w-[300px]">{{ publicBookingUrl }}</span>
                    </div>
                    <Button label="Copiar Enlace" icon="pi pi-copy" class="p-button bg-blue-600 hover:bg-blue-700 border-blue-600 font-semibold px-4 py-2.5 rounded-xl text-white text-sm shrink-0" @click="copyBookingUrl" />
                </div>
            </div>
        </div>

        <!-- Appointment Table -->
        <div class="col-span-12">
            <div class="card bg-white border border-slate-200 p-6 rounded-2xl shadow-sm">
                <Toolbar class="mb-4 bg-slate-50 border-none p-0 flex flex-col sm:flex-row gap-4 justify-between">
                    <template #start>
                        <div class="flex items-center gap-4">
                            <span class="p-input-icon-left w-full sm:w-80 p-inputgroup">
                                <span class="p-inputgroup-addon bg-slate-100 border-slate-350 text-slate-400">
                                    <i class="pi pi-search"></i>
                                </span>
                                <InputText v-model="globalFilter" placeholder="Buscar por paciente o médico..." class="w-full bg-transparent text-sm focus:outline-none text-slate-800 border-slate-300" />
                            </span>
                        </div>
                    </template>
                    <template #end>
                        <span class="text-xs text-slate-400 font-bold uppercase tracking-wider">Sede: {{ activeTenant ? activeTenant.name : 'Demo' }}</span>
                    </template>
                </Toolbar>

                <DataTable
                    :value="appointments.filter((a) => a.patientName.toLowerCase().includes(globalFilter.toLowerCase()) || a.doctorName.toLowerCase().includes(globalFilter.toLowerCase()) || a.patientId.includes(globalFilter))"
                    dataKey="id"
                    :paginator="true"
                    :rows="10"
                    :loading="loading"
                    class="p-datatable-sm"
                    responsiveLayout="scroll"
                >
                    <template #empty>
                        <div class="text-center py-12">
                            <i class="pi pi-calendar-minus text-slate-350 text-4xl mb-3"></i>
                            <p class="text-slate-500 text-sm">No hay citas médicas registradas en la agenda.</p>
                        </div>
                    </template>

                    <Column field="patientId" header="ID Paciente" :sortable="true" class="font-mono text-xs text-slate-600"></Column>
                    <Column field="patientName" header="Nombre del Paciente" :sortable="true" class="font-bold text-slate-700"></Column>

                    <Column field="doctorName" header="Médico / Especialidad" :sortable="true">
                        <template #body="slotProps">
                            <div class="flex flex-col">
                                <span class="font-bold text-slate-750 text-sm">{{ slotProps.data.doctorName }}</span>
                                <span class="text-[10px] text-slate-450 uppercase font-bold">{{ slotProps.data.specialty }}</span>
                            </div>
                        </template>
                    </Column>

                    <Column field="dateTime" header="Fecha y Hora" :sortable="true">
                        <template #body="slotProps">
                            <div class="flex flex-col">
                                <span class="text-sm font-semibold text-slate-700">{{ formatDate(slotProps.data.dateTime) }}</span>
                                <span class="text-xs text-blue-600 font-bold font-mono">{{ formatTime(slotProps.data.dateTime) }}</span>
                            </div>
                        </template>
                    </Column>

                    <Column field="status" header="Estado" :sortable="true">
                        <template #body="slotProps">
                            <Tag :severity="slotProps.data.status === 'PROGRAMADA' ? 'info' : slotProps.data.status === 'ATENDIDA' ? 'success' : 'danger'" :value="slotProps.data.status" />
                        </template>
                    </Column>

                    <Column header="Gestión de Cita" headerStyle="width: 12rem; text-align: center;">
                        <template #body="slotProps">
                            <div class="flex gap-2 justify-center" v-if="slotProps.data.status === 'PROGRAMADA'">
                                <Button label="Atender" icon="pi pi-user-edit" class="p-button-sm p-button-success bg-green-600 hover:bg-green-700 text-white font-semibold py-1.5 px-3 rounded-lg text-xs" @click="attendAppointment(slotProps.data)" />
                                <Button
                                    label="Cancelar"
                                    icon="pi pi-times"
                                    class="p-button-sm p-button-outlined p-button-danger text-red-500 border-red-300 hover:bg-red-50 font-semibold py-1.5 px-3 rounded-lg text-xs"
                                    @click="cancelAppointment(slotProps.data.id)"
                                />
                            </div>
                            <span v-else class="text-xs text-slate-400 font-semibold italic"> Cita {{ slotProps.data.status.toLowerCase() }} </span>
                        </template>
                    </Column>
                </DataTable>
            </div>
        </div>
    </div>
</template>

<style scoped>
.text-slate-750 {
    color: #334155;
}
.text-slate-450 {
    color: #64748b;
}
</style>
