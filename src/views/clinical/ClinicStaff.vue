<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useToast } from 'primevue/usetoast';
import { getActiveTenant } from '@/service/api';

const router = useRouter();
const toast = useToast();
const activeTenant = ref(getActiveTenant());
const clinicId = activeTenant.value ? activeTenant.value.id : 'demo';

const allClinicStaff = ref([]);

const defaultMockStaff = [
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

const loadClinicStaff = () => {
    const baseStaff = defaultMockStaff.filter(s => s.clinicId === clinicId);
    const disabledKey = `salud_disabled_staff_${clinicId}`;
    const disabledRaw = localStorage.getItem(disabledKey);
    const disabledIds = disabledRaw ? JSON.parse(disabledRaw) : [];
    
    const list = [];
    
    // 1. Default staff
    baseStaff.forEach(s => {
        list.push({
            id: s.id,
            name: s.name,
            role: s.role === 'Medico' ? 'Médico' : 'Enfermero/a',
            specialty: s.specialty || 'General',
            email: `${s.id}@salud.com`,
            source: 'DEFAULT',
            active: !disabledIds.includes(s.id)
        });
    });
    
    // 2. RBAC users
    const rbacRaw = localStorage.getItem('salud_rbac_users');
    if (rbacRaw) {
        try {
            const rbacUsers = JSON.parse(rbacRaw);
            rbacUsers.forEach(u => {
                if (u.allowedIPS && u.allowedIPS.includes(clinicId)) {
                    if (u.role === 'ROLE_DOCTOR' || u.role === 'ROLE_NURSE') {
                        if (!list.some(s => s.id === u.id || s.email === u.email)) {
                            list.push({
                                id: u.id,
                                name: u.name,
                                role: u.role === 'ROLE_DOCTOR' ? 'Médico' : 'Enfermero/a',
                                specialty: u.role === 'ROLE_DOCTOR' ? 'Medicina General' : 'Enfermería General',
                                email: u.email,
                                source: 'RBAC',
                                active: u.active
                            });
                        }
                    }
                }
            });
        } catch (e) {
            console.error(e);
        }
    }
    
    // 3. Accepted or Disabled Invitations
    const invitesRaw = localStorage.getItem('salud_invitations');
    if (invitesRaw) {
        try {
            const invites = JSON.parse(invitesRaw);
            invites.forEach(inv => {
                if (inv.clinicId === clinicId && (inv.status === 'ACEPTADO' || inv.status === 'DESHABILITADO')) {
                    if (!list.some(s => s.email === inv.email)) {
                        list.push({
                            id: `inv-${inv.id}`,
                            name: inv.email.split('@')[0].replace('.', ' '),
                            role: inv.role === 'ROLE_DOCTOR' ? 'Médico' : 'Enfermero/a',
                            specialty: inv.speciality || 'General',
                            email: inv.email,
                            source: 'INVITATION',
                            active: inv.status === 'ACEPTADO'
                        });
                    }
                }
            });
        } catch (e) {
            console.error(e);
        }
    }
    
    if (list.length === 0) {
        const fallback = [
            { id: 'dr-perez', name: 'Dr. Juan Pérez', role: 'Médico', specialty: 'Medicina General', email: 'dr-perez@salud.com', source: 'DEFAULT', active: !disabledIds.includes('dr-perez') },
            { id: 'enfermero-andres', name: 'Enfermero Andrés Silva', role: 'Enfermero/a', specialty: 'Enfermería General', email: 'enfermero-andres@salud.com', source: 'DEFAULT', active: !disabledIds.includes('enfermero-andres') }
        ];
        allClinicStaff.value = fallback;
    } else {
        allClinicStaff.value = list;
    }
};

const toggleStaffStatus = (staff) => {
    const newStatus = !staff.active;
    
    if (staff.source === 'DEFAULT') {
        const disabledKey = `salud_disabled_staff_${clinicId}`;
        const disabledRaw = localStorage.getItem(disabledKey);
        let disabledIds = disabledRaw ? JSON.parse(disabledRaw) : [];
        
        if (!newStatus) {
            if (!disabledIds.includes(staff.id)) {
                disabledIds.push(staff.id);
            }
        } else {
            disabledIds = disabledIds.filter(id => id !== staff.id);
        }
        localStorage.setItem(disabledKey, JSON.stringify(disabledIds));
        
    } else if (staff.source === 'RBAC') {
        const rbacRaw = localStorage.getItem('salud_rbac_users');
        if (rbacRaw) {
            const rbacUsers = JSON.parse(rbacRaw);
            const index = rbacUsers.findIndex(u => u.id === staff.id);
            if (index !== -1) {
                rbacUsers[index].active = newStatus;
                localStorage.setItem('salud_rbac_users', JSON.stringify(rbacUsers));
            }
        }
        
    } else if (staff.source === 'INVITATION') {
        const invitesRaw = localStorage.getItem('salud_invitations');
        if (invitesRaw) {
            const invites = JSON.parse(invitesRaw);
            const cleanId = staff.id.replace('inv-', '');
            const index = invites.findIndex(inv => inv.id === cleanId);
            if (index !== -1) {
                invites[index].status = newStatus ? 'ACEPTADO' : 'DESHABILITADO';
                localStorage.setItem('salud_invitations', JSON.stringify(invites));
            }
        }
    }
    
    staff.active = newStatus;
    
    toast.add({
        severity: newStatus ? 'success' : 'warn',
        summary: newStatus ? 'Profesional Habilitado' : 'Profesional Deshabilitado',
        detail: `El estado de ${staff.name} ha sido actualizado a ${newStatus ? 'Activo' : 'Inactivo'}.`,
        life: 3000
    });
    
    loadClinicStaff();
};

onMounted(() => {
    loadClinicStaff();
});
</script>

<template>
    <Toast />

    <div class="grid grid-cols-12 gap-6">
        <!-- Back and Header -->
        <div class="col-span-12 flex items-center gap-3 mb-2">
            <Button icon="pi pi-arrow-left" class="p-button-outlined p-button-secondary rounded-xl text-slate-600 border-slate-300" @click="router.push('/clinical/invitations')" />
            <div>
                <h3 class="text-lg font-extrabold text-slate-800 m-0">Directorio de Profesionales de la Sede</h3>
                <p class="text-xs text-slate-450 mt-0.5">Gestione el estado de médicos y enfermeros activos para: {{ activeTenant ? activeTenant.name : 'Sede Demo' }}</p>
            </div>
        </div>

        <div class="col-span-12">
            <div class="bg-white border border-slate-200 p-6 sm:p-8 rounded-3xl shadow-sm space-y-4">
                <div class="flex justify-between items-center">
                    <h4 class="font-extrabold text-slate-800 text-sm flex items-center gap-2">
                        <i class="pi pi-users text-slate-450"></i> Directorio Activo de la Sede
                    </h4>
                    <span class="text-[10px] text-slate-500 uppercase tracking-widest font-extrabold bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-lg">Personal Registrado: {{ allClinicStaff.length }}</span>
                </div>
                <p class="text-xs text-slate-400">
                    Maneje los médicos y enfermeros activos en esta sede. Si un profesional se desvincula o se va de vacaciones, puede cambiar su estado a <strong>Deshabilitado</strong> para removerlo instantáneamente de las opciones de agendamiento de citas y disponibilidad.
                </p>

                <DataTable :value="allClinicStaff" class="p-datatable-sm" responsiveLayout="scroll">
                    <template #empty>
                        <div class="text-center py-8 text-slate-500 text-xs">No hay profesionales registrados o activos en esta sede.</div>
                    </template>

                    <Column field="name" header="Nombre del Profesional" :sortable="true">
                        <template #body="slotProps">
                            <div class="flex flex-col">
                                <span class="font-bold text-slate-700 text-xs">{{ slotProps.data.name }}</span>
                                <span class="text-[10px] text-slate-400 font-mono">{{ slotProps.data.email }}</span>
                            </div>
                        </template>
                    </Column>

                    <Column field="role" header="Cargo" :sortable="true" class="text-xs"></Column>
                    <Column field="specialty" header="Especialidad / Área" class="text-xs"></Column>

                    <Column field="active" header="Estado">
                        <template #body="slotProps">
                            <span class="px-2.5 py-0.5 rounded text-[9px] font-bold inline-block" :class="slotProps.data.active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'">
                                {{ slotProps.data.active ? 'HABILITADO' : 'DESHABILITADO' }}
                            </span>
                        </template>
                    </Column>

                    <Column header="Acciones" headerStyle="width: 12rem; text-align: center;">
                        <template #body="slotProps">
                            <div class="flex justify-center">
                                <Button
                                    :label="slotProps.data.active ? 'Deshabilitar' : 'Habilitar'"
                                    :icon="slotProps.data.active ? 'pi pi-user-minus' : 'pi pi-user-plus'"
                                    class="p-button-sm font-bold px-3 py-1.5 rounded-xl transition-all border text-[10px]"
                                    :class="slotProps.data.active ? 'bg-red-50 hover:bg-red-100 text-red-650 border-red-200' : 'bg-green-50 hover:bg-green-100 text-green-750 border-green-200'"
                                    @click="toggleStaffStatus(slotProps.data)"
                                />
                            </div>
                        </template>
                    </Column>
                </DataTable>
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
</style>
