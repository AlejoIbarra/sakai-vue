<script setup>
import { ref, onMounted, computed } from 'vue';
import { useToast } from 'primevue/usetoast';
import { getActiveTenant, getStaffByClinic } from '@/service/api';

const toast = useToast();
const activeTenant = ref(getActiveTenant());
const clinicId = activeTenant.value ? activeTenant.value.id : 'demo';

const schedules = ref([]);
const displayDialog = ref(false);
const submitted = ref(false);
const selectedPractitioner = ref(null);

const staffMembers = ref(getStaffByClinic(clinicId));

const daysOfWeek = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

const currentSchedule = ref({
    practitionerId: '',
    days: [],
    startTime: '08:00',
    endTime: '12:00',
    slotDuration: 30
});

const defaultMockSchedules = computed(() => {
    const list = staffMembers.value;
    if (list.length >= 2) {
        return [
            { id: '1', practitionerId: list[0].id, practitionerName: list[0].name, specialty: list[0].specialty || list[0].specialty || 'Medicina General', days: ['Lunes', 'Miércoles', 'Viernes'], startTime: '08:00', endTime: '12:00', slotDuration: 20 },
            { id: '2', practitionerId: list[1].id, practitionerName: list[1].name, specialty: list[1].specialty || list[1].specialty || 'Enfermería General', days: ['Martes', 'Jueves'], startTime: '14:00', endTime: '18:00', slotDuration: 30 }
        ];
    }
    return [];
});

const loadSchedules = () => {
    const key = `salud_schedules_${clinicId}`;
    const local = localStorage.getItem(key);
    if (local) {
        schedules.value = JSON.parse(local);
    } else {
        localStorage.setItem(key, JSON.stringify(defaultMockSchedules.value));
        schedules.value = defaultMockSchedules.value;
    }
};

const editSchedule = (schedule) => {
    selectedPractitioner.value = staffMembers.value.find((s) => s.id === schedule.practitionerId);
    currentSchedule.value = {
        id: schedule.id,
        practitionerId: schedule.practitionerId,
        days: [...schedule.days],
        startTime: schedule.startTime,
        endTime: schedule.endTime,
        slotDuration: schedule.slotDuration
    };
    displayDialog.value = true;
};

const openNew = () => {
    selectedPractitioner.value = staffMembers.value[0];
    currentSchedule.value = {
        practitionerId: staffMembers.value[0].id,
        days: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'],
        startTime: '08:00',
        endTime: '12:00',
        slotDuration: 20
    };
    submitted.value = false;
    displayDialog.value = true;
};

const saveSchedule = () => {
    submitted.value = true;
    if (currentSchedule.value.days.length === 0) {
        toast.add({ severity: 'warn', summary: 'Campos requeridos', detail: 'Debe seleccionar al menos un día de la semana.', life: 3000 });
        return;
    }

    const practitioner = staffMembers.value.find((s) => s.id === currentSchedule.value.practitionerId);
    const key = `salud_schedules_${clinicId}`;

    if (currentSchedule.value.id) {
        // Editar
        const index = schedules.value.findIndex((s) => s.id === currentSchedule.value.id);
        schedules.value[index] = {
            ...schedules.value[index],
            practitionerId: currentSchedule.value.practitionerId,
            practitionerName: practitioner.name,
            specialty: practitioner.specialty,
            days: [...currentSchedule.value.days],
            startTime: currentSchedule.value.startTime,
            endTime: currentSchedule.value.endTime,
            slotDuration: currentSchedule.value.slotDuration
        };
        toast.add({ severity: 'success', summary: 'Horario Actualizado', detail: `El horario de ${practitioner.name} fue guardado.`, life: 3000 });
    } else {
        // Nuevo
        const newObj = {
            id: Math.random().toString(),
            practitionerId: currentSchedule.value.practitionerId,
            practitionerName: practitioner.name,
            specialty: practitioner.specialty,
            days: [...currentSchedule.value.days],
            startTime: currentSchedule.value.startTime,
            endTime: currentSchedule.value.endTime,
            slotDuration: currentSchedule.value.slotDuration
        };
        schedules.value.push(newObj);
        toast.add({ severity: 'success', summary: 'Horario Asignado', detail: `Se configuró la agenda de ${practitioner.name}.`, life: 3000 });
    }

    localStorage.setItem(key, JSON.stringify(schedules.value));
    displayDialog.value = false;
};

const deleteSchedule = (id) => {
    const key = `salud_schedules_${clinicId}`;
    schedules.value = schedules.value.filter((s) => s.id !== id);
    localStorage.setItem(key, JSON.stringify(schedules.value));
    toast.add({ severity: 'info', summary: 'Horario Removido', detail: 'El horario seleccionado ha sido eliminado.', life: 3000 });
};

onMounted(() => {
    loadSchedules();
});
</script>

<template>
    <Toast />

    <div class="grid grid-cols-12 gap-6">
        <!-- Info Banner -->
        <div class="col-span-12">
            <div class="bg-blue-600/10 border border-blue-500/20 text-blue-700 p-5 rounded-2xl flex items-start gap-4 shadow-sm">
                <div class="w-10 h-10 rounded-xl bg-blue-500/15 flex items-center justify-center text-blue-600 shrink-0">
                    <i class="pi pi-calendar-plus text-xl animate-pulse"></i>
                </div>
                <div>
                    <h4 class="font-bold text-sm text-slate-800">Administración de Jornadas y Disponibilidad</h4>
                    <p class="text-xs text-slate-500 mt-1 leading-relaxed">
                        Defina los días laborables, las horas de entrada y salida, y el tiempo de atención asignado a cada profesional en la sede **{{ activeTenant ? activeTenant.name : 'Demo' }}**. Las citas públicas se generarán automáticamente
                        respetando estas reglas de asignación.
                    </p>
                </div>
            </div>
        </div>

        <!-- Schedules List Card -->
        <div class="col-span-12">
            <div class="card bg-white border border-slate-200 p-6 rounded-2xl shadow-sm">
                <Toolbar class="mb-4 bg-slate-50 border-none p-0 flex flex-col sm:flex-row gap-4 justify-between">
                    <template #start>
                        <div class="flex items-center gap-3">
                            <div class="w-9 h-9 bg-blue-600/10 border border-blue-500/20 text-blue-600 flex items-center justify-center rounded-xl">
                                <i class="pi pi-users text-sm"></i>
                            </div>
                            <div>
                                <h4 class="font-extrabold text-slate-800 text-base m-0">Horarios del Personal Activo</h4>
                                <p class="text-xs text-slate-400">Total de profesionales con agendas programadas: {{ schedules.length }}</p>
                            </div>
                        </div>
                    </template>
                    <template #end>
                        <Button label="Configurar Nuevo Horario" icon="pi pi-plus" class="p-button bg-blue-600 hover:bg-blue-700 border-blue-600 font-semibold px-4 py-2.5 rounded-xl text-white text-sm shadow-sm" @click="openNew" />
                    </template>
                </Toolbar>

                <DataTable :value="schedules" dataKey="id" :paginator="true" :rows="10" class="p-datatable-sm" responsiveLayout="scroll">
                    <template #empty>
                        <div class="text-center py-12">
                            <i class="pi pi-calendar-times text-slate-300 text-4xl mb-3"></i>
                            <p class="text-slate-500 text-sm">No se han definido horarios para el personal clínico en esta sede.</p>
                        </div>
                    </template>

                    <Column field="practitionerName" header="Profesional" :sortable="true" class="font-bold text-slate-700"></Column>
                    <Column field="specialty" header="Especialidad / Área" :sortable="true">
                        <template #body="slotProps">
                            <span class="text-xs bg-slate-100 text-slate-650 px-2 py-0.5 rounded font-semibold">
                                {{ slotProps.data.specialty }}
                            </span>
                        </template>
                    </Column>

                    <Column field="days" header="Días Disponibles">
                        <template #body="slotProps">
                            <div class="flex flex-wrap gap-1">
                                <span v-for="d in slotProps.data.days" :key="d" class="text-[10px] font-bold bg-blue-100 text-blue-700 px-2 py-0.5 rounded">
                                    {{ d.substring(0, 3) }}
                                </span>
                            </div>
                        </template>
                    </Column>

                    <Column header="Franja Horaria">
                        <template #body="slotProps">
                            <span class="text-xs font-mono text-slate-600 font-semibold">
                                <i class="pi pi-clock text-[10px] mr-1 text-slate-450"></i>
                                {{ slotProps.data.startTime }} - {{ slotProps.data.endTime }}
                            </span>
                        </template>
                    </Column>

                    <Column field="slotDuration" header="Duración de Consulta">
                        <template #body="slotProps">
                            <span class="text-xs font-semibold text-slate-500"> {{ slotProps.data.slotDuration }} minutos </span>
                        </template>
                    </Column>

                    <Column header="Acciones" headerStyle="width: 8rem; text-align: center;">
                        <template #body="slotProps">
                            <div class="flex gap-2 justify-center">
                                <Button icon="pi pi-pencil" class="p-button-text p-button-rounded text-blue-600 hover:bg-blue-50" @click="editSchedule(slotProps.data)" />
                                <Button icon="pi pi-trash" class="p-button-text p-button-rounded text-red-500 hover:bg-red-50" @click="deleteSchedule(slotProps.data.id)" />
                            </div>
                        </template>
                    </Column>
                </DataTable>
            </div>
        </div>

        <!-- Schedule Editor Dialog -->
        <Dialog
            v-model:visible="displayDialog"
            :style="{ width: '500px' }"
            :header="currentSchedule.id ? 'Modificar Disponibilidad' : 'Programar Nueva Disponibilidad'"
            :modal="true"
            class="p-fluid bg-white text-slate-800 border border-slate-200 rounded-2xl overflow-hidden shadow-2xl"
            contentClass="bg-white border-t border-slate-100 text-slate-700 p-6"
        >
            <div class="space-y-4 pt-2">
                <!-- Profesional Selector -->
                <div class="field">
                    <label for="practitioner" class="block text-sm font-semibold mb-1 text-slate-600">Profesional Médico / Enfermero</label>
                    <select id="practitioner" v-model="currentSchedule.practitionerId" class="w-full bg-white border border-slate-300 text-slate-800 rounded-lg p-2.5 focus:border-blue-500 focus:outline-none" :disabled="!!currentSchedule.id">
                        <option v-for="staff in staffMembers" :key="staff.id" :value="staff.id">{{ staff.name }} ({{ staff.specialty }})</option>
                    </select>
                </div>

                <!-- Días de la semana Checkboxes -->
                <div class="field">
                    <label class="block text-sm font-semibold mb-2 text-slate-600">Días Laborales</label>
                    <div class="grid grid-cols-3 gap-2">
                        <div v-for="day in daysOfWeek" :key="day" class="flex items-center bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                            <Checkbox :id="`day-${day}`" name="days" :value="day" v-model="currentSchedule.days" class="mr-2" />
                            <label :for="`day-${day}`" class="text-xs text-slate-700 font-semibold cursor-pointer select-none">{{ day }}</label>
                        </div>
                    </div>
                    <small class="text-red-500 block mt-1" v-if="submitted && currentSchedule.days.length === 0">Debe seleccionar al menos un día.</small>
                </div>

                <!-- Horarios de entrada y salida -->
                <div class="grid grid-cols-2 gap-4">
                    <div class="field">
                        <label for="start-time" class="block text-sm font-semibold mb-1 text-slate-500">Hora de Inicio</label>
                        <select id="start-time" v-model="currentSchedule.startTime" class="w-full bg-white border border-slate-300 text-slate-800 rounded-lg p-2 focus:outline-none focus:border-blue-500">
                            <option value="07:00">07:00 AM</option>
                            <option value="08:00">08:00 AM</option>
                            <option value="09:00">09:00 AM</option>
                            <option value="10:00">10:00 AM</option>
                            <option value="13:00">01:00 PM</option>
                            <option value="14:00">02:00 PM</option>
                        </select>
                    </div>
                    <div class="field">
                        <label for="end-time" class="block text-sm font-semibold mb-1 text-slate-500">Hora de Cierre</label>
                        <select id="end-time" v-model="currentSchedule.endTime" class="w-full bg-white border border-slate-300 text-slate-800 rounded-lg p-2 focus:outline-none focus:border-blue-500">
                            <option value="12:00">12:00 PM</option>
                            <option value="13:00">01:00 PM</option>
                            <option value="16:00">04:00 PM</option>
                            <option value="17:00">05:00 PM</option>
                            <option value="18:00">06:00 PM</option>
                            <option value="20:00">08:00 PM</option>
                        </select>
                    </div>
                </div>

                <!-- Duración del Slot -->
                <div class="field">
                    <label for="slot-duration" class="block text-sm font-semibold mb-1 text-slate-600">Duración del Turno / Consulta</label>
                    <select id="slot-duration" v-model="currentSchedule.slotDuration" class="w-full bg-white border border-slate-300 text-slate-800 rounded-lg p-2.5 focus:border-blue-500 focus:outline-none">
                        <option :value="15">15 Minutos</option>
                        <option :value="20">20 Minutos</option>
                        <option :value="30">30 Minutos</option>
                        <option :value="45">45 Minutos</option>
                        <option :value="60">60 Minutos</option>
                    </select>
                </div>
            </div>

            <template #footer>
                <div class="flex gap-3 justify-end mt-4 border-t border-slate-100 pt-4">
                    <Button label="Cancelar" icon="pi pi-times" class="p-button-text p-button-secondary text-slate-500 hover:text-slate-700" @click="displayDialog = false" />
                    <Button label="Guardar Configuración" icon="pi pi-check" class="p-button bg-blue-600 hover:bg-blue-700 border-blue-600 text-white font-semibold px-4" @click="saveSchedule" />
                </div>
            </template>
        </Dialog>
    </div>
</template>

<style scoped>
.text-slate-650 {
    color: #475569;
}
.text-slate-450 {
    color: #64748b;
}
</style>
