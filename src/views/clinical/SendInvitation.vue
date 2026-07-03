<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useToast } from 'primevue/usetoast';
import { getActiveTenant } from '@/service/api';

const router = useRouter();
const toast = useToast();
const activeTenant = ref(getActiveTenant());
const clinicId = activeTenant.value ? activeTenant.value.id : 'demo';

const invitations = ref([]);
const loading = ref(false);
const submitted = ref(false);

const inviteForm = ref({
    email: '',
    role: 'ROLE_DOCTOR',
    speciality: 'Medicina General'
});

const rolesList = [
    { label: 'Médico', value: 'ROLE_DOCTOR' },
    { label: 'Administrador de Sede (IPS)', value: 'ROLE_CLINIC_ADMIN' },
    { label: 'Enfermero/a', value: 'ROLE_NURSE' },
    { label: 'Recepcionista', value: 'ROLE_RECEPTIONIST' }
];

const specialities = ['Medicina General', 'Pediatría', 'Ginecología y Obstetricia', 'Cardiología', 'Ortopedia', 'Urgencias', 'Infectología'];

const defaultMockInvites = [
    { id: '1', email: 'dra.helena@email.com', role: 'ROLE_DOCTOR', speciality: 'Pediatría', status: 'PENDIENTE', dateSent: '2026-06-08T10:00:00Z', clinicId: 'clinica-sabana' },
    { id: '2', email: 'carlos.admin@email.com', role: 'ROLE_CLINIC_ADMIN', speciality: 'N/A', status: 'ACEPTADO', dateSent: '2026-06-05T14:30:00Z', clinicId: 'clinica-sabana' },
    { id: '3', email: 'enfermero.andres@email.com', role: 'ROLE_NURSE', speciality: 'N/A', status: 'EXPIRADO', dateSent: '2026-05-20T08:00:00Z', clinicId: 'clinica-sabana' }
];

const loadInvitations = () => {
    const local = localStorage.getItem('salud_invitations');
    let list = local ? JSON.parse(local) : defaultMockInvites;
    list = list.map(item => ({ ...item, clinicId: item.clinicId || clinicId }));
    invitations.value = list.filter(item => item.clinicId === clinicId);
};

const sendInvitation = () => {
    submitted.value = true;

    if (!inviteForm.value.email.trim()) {
        toast.add({ severity: 'warn', summary: 'Correo requerido', detail: 'Por favor ingrese el correo electrónico del profesional.', life: 3000 });
        return;
    }

    loading.value = true;
    setTimeout(() => {
        const newInvite = {
            id: Math.random().toString(),
            email: inviteForm.value.email,
            role: inviteForm.value.role,
            speciality: inviteForm.value.role === 'ROLE_DOCTOR' ? inviteForm.value.speciality : 'N/A',
            status: 'PENDIENTE',
            dateSent: new Date().toISOString(),
            clinicId: clinicId
        };

        const local = localStorage.getItem('salud_invitations');
        let list = local ? JSON.parse(local) : [...defaultMockInvites];
        list.unshift(newInvite);
        localStorage.setItem('salud_invitations', JSON.stringify(list));
        
        loadInvitations();

        toast.add({
            severity: 'success',
            summary: 'Invitación Enviada',
            detail: `Enlace de registro enviado a ${inviteForm.value.email}.`,
            life: 4000
        });

        inviteForm.value.email = '';
        submitted.value = false;
        loading.value = false;
    }, 1200);
};

const simulateAcceptInvite = (id) => {
    const local = localStorage.getItem('salud_invitations');
    if (local) {
        const list = JSON.parse(local);
        const index = list.findIndex(item => item.id === id);
        if (index !== -1) {
            list[index].status = 'ACEPTADO';
            localStorage.setItem('salud_invitations', JSON.stringify(list));
            toast.add({ severity: 'success', summary: 'Invitación Aceptada', detail: 'El profesional completó el registro y ahora está activo en la sede.', life: 3000 });
            loadInvitations();
        }
    }
};

const deleteInvite = (id) => {
    const local = localStorage.getItem('salud_invitations');
    if (local) {
        const list = JSON.parse(local);
        const filtered = list.filter(item => item.id !== id);
        localStorage.setItem('salud_invitations', JSON.stringify(filtered));
        toast.add({ severity: 'info', summary: 'Invitación Eliminada', detail: 'La invitación fue removida.', life: 3000 });
        loadInvitations();
    }
};

const getRoleLabel = (roleVal) => {
    const labels = {
        ROLE_DOCTOR: 'Médico',
        ROLE_CLINIC_ADMIN: 'Administrador de Sede',
        ROLE_NURSE: 'Enfermero/a',
        ROLE_RECEPTIONIST: 'Recepcionista'
    };
    return labels[roleVal] || roleVal;
};

const formatDate = (isoString) => {
    const d = new Date(isoString);
    return d.toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' });
};

onMounted(() => {
    loadInvitations();
});
</script>

<template>
    <Toast />

    <div class="grid grid-cols-12 gap-6">
        <!-- Back and Header -->
        <div class="col-span-12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-2">
            <div class="flex items-center gap-3">
                <Button icon="pi pi-arrow-left" class="p-button-outlined p-button-secondary rounded-xl text-slate-600 border-slate-300" @click="router.push('/clinical/invitations')" />
                <div>
                    <h3 class="text-lg font-extrabold text-slate-800 m-0">Enviar Invitaciones por Correo</h3>
                    <p class="text-xs text-slate-450 mt-0.5">Invite nuevos médicos y enfermeros a la sede active: {{ activeTenant ? activeTenant.name : 'Sede Demo' }}</p>
                </div>
            </div>
        </div>

        <div class="col-span-12">
            <div class="grid grid-cols-12 gap-6">
                <!-- Left: Form -->
                <div class="col-span-12 lg:col-span-4 bg-white border border-slate-200 p-6 rounded-3xl shadow-sm h-fit space-y-4">
                    <h4 class="font-bold text-slate-800 text-sm m-0">Nueva Invitación</h4>
                    
                    <form @submit.prevent="sendInvitation" class="space-y-4">
                        <div class="field">
                            <label for="email" class="block text-xs font-semibold mb-1 text-slate-655">Correo Electrónico *</label>
                            <InputText id="email" type="email" v-model="inviteForm.email" placeholder="Ej: medico@email.com" class="w-full bg-slate-50 text-slate-850 border-slate-300 rounded-xl px-3 py-2 text-xs" />
                            <small class="text-red-500 text-[10px]" v-if="submitted && !inviteForm.email">Requerido.</small>
                        </div>

                        <div class="field">
                            <label for="role" class="block text-xs font-semibold mb-1 text-slate-655">Rol Asignado</label>
                            <select id="role" v-model="inviteForm.role" class="w-full bg-white border border-slate-300 text-slate-850 rounded-lg p-2.5 focus:border-blue-500 focus:outline-none text-xs">
                                <option v-for="r in rolesList" :key="r.value" :value="r.value">{{ r.label }}</option>
                            </select>
                        </div>

                        <div v-if="inviteForm.role === 'ROLE_DOCTOR'" class="field">
                            <label for="speciality" class="block text-xs font-semibold mb-1 text-slate-655">Especialidad Médica</label>
                            <select id="speciality" v-model="inviteForm.speciality" class="w-full bg-white border border-slate-300 text-slate-850 rounded-lg p-2.5 focus:border-blue-500 focus:outline-none text-xs">
                                <option v-for="s in specialities" :key="s" :value="s">{{ s }}</option>
                            </select>
                        </div>

                        <Button type="submit" label="Enviar Invitación" icon="pi pi-paper-plane" class="w-full bg-blue-600 hover:bg-blue-700 border-blue-600 text-white font-semibold px-4 py-2.5 rounded-xl shadow-sm text-xs" :loading="loading" />
                    </form>
                </div>

                <!-- Right: Table History -->
                <div class="col-span-12 lg:col-span-8 bg-white border border-slate-200 p-6 rounded-3xl shadow-sm space-y-4">
                    <h4 class="font-bold text-slate-800 text-sm m-0">Historial de Invitaciones</h4>
                    
                    <DataTable :value="invitations" class="p-datatable-sm" responsiveLayout="scroll">
                        <template #empty>
                            <div class="text-center py-6 text-slate-500 text-xs">No hay invitaciones registradas en esta clínica.</div>
                        </template>

                        <Column field="email" header="Correo Destinatario" :sortable="true" class="font-bold text-slate-700 text-xs"></Column>

                        <Column field="role" header="Rol" :sortable="true">
                            <template #body="slotProps">
                                <span class="text-xs">{{ getRoleLabel(slotProps.data.role) }}</span>
                            </template>
                        </Column>

                        <Column field="speciality" header="Especialidad" class="text-xs"></Column>

                        <Column field="dateSent" header="Fecha de Envío" :sortable="true">
                            <template #body="slotProps">
                                <span class="text-xs">{{ formatDate(slotProps.data.dateSent) }}</span>
                            </template>
                        </Column>

                        <Column field="status" header="Estado">
                            <template #body="slotProps">
                                <span class="px-2.5 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wide inline-block" :class="{
                                    'bg-amber-100 text-amber-700': slotProps.data.status === 'PENDIENTE',
                                    'bg-green-100 text-green-700': slotProps.data.status === 'ACEPTADO',
                                    'bg-red-100 text-red-700': slotProps.data.status === 'EXPIRADO',
                                    'bg-slate-100 text-slate-700': slotProps.data.status === 'DESHABILITADO'
                                }">{{ slotProps.data.status }}</span>
                            </template>
                        </Column>

                        <Column header="Acciones" headerStyle="width: 10rem; text-align: center;">
                            <template #body="slotProps">
                                <div class="flex gap-2 justify-center">
                                    <Button
                                        v-if="slotProps.data.status === 'PENDIENTE'"
                                        label="Aceptar Demo"
                                        icon="pi pi-check-circle"
                                        class="p-button-text p-button-sm p-button-success font-bold text-green-650 hover:bg-green-50/50 p-1 px-2 rounded-lg text-[10px]"
                                        @click="simulateAcceptInvite(slotProps.data.id)"
                                        v-tooltip.bottom="'Simular aceptación de invitación'"
                                    />
                                    <Button icon="pi pi-trash" class="p-button-text p-button-rounded text-red-500 hover:bg-red-50" @click="deleteInvite(slotProps.data.id)" />
                                </div>
                            </template>
                        </Column>
                    </DataTable>
                </div>
            </div>
        </div>
    </div>
</template>

<style scoped>
.text-slate-850 {
    color: #1e293b;
}
.text-slate-450 {
    color: #64748b;
}
.text-slate-655 {
    color: #475569;
}
</style>
