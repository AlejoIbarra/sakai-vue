<script setup>
import { ref, onMounted, computed, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useToast } from 'primevue/usetoast';
import { isDemoMode, getStaffByClinic } from '@/service/api';

const route = useRoute();
const toast = useToast();
const clinicId = route.params.clinicId || 'demo';

const clinicName = ref('Cargando sede...');
const schedules = ref([]);
const appointments = ref([]);
const step = ref(1); // 1: Specialty & Doctor, 2: Date & Time, 3: Patient Form, 4: Confirmed

// Filtros y Selección
const selectedSpecialty = ref('');
const selectedDoctorId = ref('');
const selectedDate = ref('');
const selectedTimeSlot = ref('');

// Formulario del Paciente
const patientForm = ref({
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

const confirmedAppointment = ref(null);

const specialties = ['Medicina General', 'Pediatría', 'Cardiología', 'Enfermería General'];

const staffMembers = ref([]);

const epsList = [
    { name: 'SURA', id: 'sura' },
    { name: 'Sanitas', id: 'sanitas' },
    { name: 'Compensar', id: 'compensar' },
    { name: 'Nueva EPS', id: 'nueva-eps' },
    { name: 'Salud Total', id: 'salud-total' }
];

const regimes = ['Contributivo', 'Subsidiado', 'Particular', 'Especial'];

// Médicos filtrados por la especialidad seleccionada
const filteredDoctors = computed(() => {
    if (!selectedSpecialty.value) return [];
    return staffMembers.value.filter((doc) => doc.specialty === selectedSpecialty.value);
});

// Cargar datos del clinic y disponibilidad
const initData = () => {
    // 1. Obtener nombre de la clínica
    const localClinics = localStorage.getItem('salud_mock_clinics');
    if (localClinics) {
        const list = JSON.parse(localClinics);
        const found = list.find((c) => c.id === clinicId);
        clinicName.value = found ? found.name : `Sede Hospitalaria ${clinicId.toUpperCase()}`;
    } else {
        clinicName.value = `Clínica de Especialidades (${clinicId})`;
    }

    // Cargar personal de salud de la clínica
    staffMembers.value = getStaffByClinic(clinicId);

    // 2. Cargar Horarios
    const scheduleKey = `salud_schedules_${clinicId}`;
    const localSchedules = localStorage.getItem(scheduleKey);
    if (localSchedules) {
        schedules.value = JSON.parse(localSchedules);
    } else {
        // Horarios por defecto si no existen, basados en el personal de la clínica
        const list = staffMembers.value;
        if (list.length >= 2) {
            schedules.value = [
                { id: '1', practitionerId: list[0].id, practitionerName: list[0].name, specialty: list[0].specialty || 'Medicina General', days: ['Lunes', 'Miércoles', 'Viernes'], startTime: '08:00', endTime: '12:00', slotDuration: 30 },
                { id: '2', practitionerId: list[1].id, practitionerName: list[1].name, specialty: list[1].specialty || 'Enfermería General', days: ['Martes', 'Jueves'], startTime: '14:00', endTime: '18:00', slotDuration: 30 }
            ];
        } else if (list.length === 1) {
            schedules.value = [
                { id: '1', practitionerId: list[0].id, practitionerName: list[0].name, specialty: list[0].specialty || 'Medicina General', days: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'], startTime: '08:00', endTime: '14:00', slotDuration: 30 }
            ];
        } else {
            schedules.value = [];
        }
    }

    // 3. Cargar Citas Agendadas
    const appKey = `salud_appointments_${clinicId}`;
    const localApps = localStorage.getItem(appKey);
    if (localApps) {
        appointments.value = JSON.parse(localApps);
    }
};

// Generar Slots de Horas disponibles dinámicamente
const availableTimeSlots = computed(() => {
    if (!selectedDoctorId.value || !selectedDate.value) return [];

    const dateObj = new Date(selectedDate.value + 'T00:00:00');
    const daysName = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    const selectedDayName = daysName[dateObj.getDay()];

    // Buscar el horario configurado para este doctor en este día
    const doctorSchedule = schedules.value.find((s) => s.practitionerId === selectedDoctorId.value && s.days.includes(selectedDayName));
    if (!doctorSchedule) return [];

    // Generar franjas horarias
    const slots = [];
    const [startH, startM] = doctorSchedule.startTime.split(':').map(Number);
    const [endH, endM] = doctorSchedule.endTime.split(':').map(Number);
    const duration = doctorSchedule.slotDuration; // en minutos

    let current = new Date();
    current.setHours(startH, startM, 0, 0);

    const endLimit = new Date();
    endLimit.setHours(endH, endM, 0, 0);

    while (current < endLimit) {
        const timeString = current.toTimeString().substring(0, 5); // "HH:MM"

        // Formatear fecha/hora ISO para cruzar con citas ocupadas
        const slotIso = `${selectedDate.value}T${timeString}:00Z`;

        // Validar si ya está ocupada
        const isOccupied = appointments.value.some((app) => app.doctorId === selectedDoctorId.value && app.dateTime.substring(0, 16) === slotIso.substring(0, 16) && app.status !== 'CANCELADA');

        if (!isOccupied) {
            slots.push(timeString);
        }

        // Incrementar slot
        current.setMinutes(current.getMinutes() + duration);
    }

    return slots;
});

// Reiniciar valores al cambiar filtros
watch(selectedSpecialty, () => {
    selectedDoctorId.value = '';
    selectedDate.value = '';
    selectedTimeSlot.value = '';
});

watch(selectedDoctorId, () => {
    selectedDate.value = '';
    selectedTimeSlot.value = '';
});

watch(selectedDate, () => {
    selectedTimeSlot.value = '';
});

// Navegación de Flujo
const nextStep = () => {
    if (step.value === 1) {
        if (!selectedSpecialty.value || !selectedDoctorId.value) {
            toast.add({ severity: 'warn', summary: 'Selección requerida', detail: 'Debe seleccionar especialidad y profesional.', life: 3000 });
            return;
        }
        step.value = 2;
    } else if (step.value === 2) {
        if (!selectedDate.value || !selectedTimeSlot.value) {
            toast.add({ severity: 'warn', summary: 'Selección requerida', detail: 'Debe elegir fecha y hora para la consulta.', life: 3000 });
            return;
        }
        step.value = 3;
    }
};

const prevStep = () => {
    if (step.value > 1) {
        step.value -= 1;
    }
};

const getDoctorName = (id) => {
    const doc = staffMembers.value.find((s) => s.id === id);
    return doc ? doc.name : id;
};

// Guardar Agendamiento
const bookAppointment = () => {
    if (!patientForm.value.identifier.trim() || !patientForm.value.firstName.trim() || !patientForm.value.lastName.trim() || !patientForm.value.birthDate) {
        toast.add({ severity: 'warn', summary: 'Campos requeridos', detail: 'Complete la identificación, nombres, apellidos y fecha de nacimiento.', life: 3000 });
        return;
    }

    // 1. Crear el objeto cita
    const appointmentIsoString = `${selectedDate.value}T${selectedTimeSlot.value}:00Z`;
    const newAppointment = {
        id: `app-${Math.random().toString().substring(2, 9)}`,
        patientId: patientForm.value.identifier,
        patientName: `${patientForm.value.firstName} ${patientForm.value.lastName}`,
        doctorId: selectedDoctorId.value,
        doctorName: getDoctorName(selectedDoctorId.value),
        specialty: selectedSpecialty.value,
        dateTime: appointmentIsoString,
        status: 'PROGRAMADA'
    };

    // Guardar en la agenda de la clínica
    const appKey = `salud_appointments_${clinicId}`;
    const updatedApps = [...appointments.value, newAppointment];
    localStorage.setItem(appKey, JSON.stringify(updatedApps));
    appointments.value = updatedApps;

    // 2. Registrar el paciente automáticamente en el listado central si no existe
    const patientKey = isDemoMode() ? 'salud_mock_patients' : 'salud_mock_patients'; // En ambos casos cae en local storage en front
    const localPatients = localStorage.getItem(patientKey);
    let patientList = [];
    if (localPatients) {
        patientList = JSON.parse(localPatients);
    }

    const patientExists = patientList.some((p) => p.identifier === patientForm.value.identifier);
    if (!patientExists) {
        const newPatient = {
            id: Math.random().toString(),
            identifier: patientForm.value.identifier,
            firstName: patientForm.value.firstName,
            lastName: patientForm.value.lastName,
            gender: patientForm.value.gender,
            birthDate: patientForm.value.birthDate,
            email: patientForm.value.email || 'no-email@salud.com',
            phone: patientForm.value.phone || 'N/A',
            epsId: patientForm.value.epsId,
            regime: patientForm.value.regime
        };
        patientList.push(newPatient);
        localStorage.setItem(patientKey, JSON.stringify(patientList));
    }

    // 3. Confirmar agendamiento
    confirmedAppointment.value = newAppointment;
    step.value = 4;
    toast.add({ severity: 'success', summary: 'Cita Agendada', detail: 'Su cita ha sido confirmada con éxito.', life: 3000 });
};

onMounted(() => {
    initData();
});
</script>

<template>
    <Toast />

    <div class="bg-slate-50 min-h-screen text-slate-800 flex flex-col font-sans px-4 py-8">
        <!-- Main Form Container -->
        <div class="max-w-xl w-full mx-auto bg-white border border-slate-200 p-6 sm:p-10 rounded-3xl shadow-xl flex-grow flex flex-col justify-between min-h-[500px]">
            <!-- Header -->
            <div class="text-center mb-8">
                <div class="w-14 h-14 bg-blue-600/10 border border-blue-500/20 rounded-2xl flex items-center justify-center mx-auto mb-3 text-blue-600">
                    <i class="pi pi-calendar-plus text-2xl animate-pulse"></i>
                </div>
                <h2 class="text-2xl font-extrabold text-slate-900 tracking-tight">{{ clinicName }}</h2>
                <p class="text-xs text-blue-650 font-bold uppercase tracking-wider mt-1">Portal de Agendamiento de Citas</p>

                <!-- Progress indicator steps -->
                <div class="flex items-center justify-center gap-2 mt-5" v-if="step < 4">
                    <span class="w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center" :class="step === 1 ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-400'">1</span>
                    <span class="w-8 border-t border-slate-200"></span>
                    <span class="w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center" :class="step === 2 ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-400'">2</span>
                    <span class="w-8 border-t border-slate-200"></span>
                    <span class="w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center" :class="step === 3 ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-400'">3</span>
                </div>
            </div>

            <!-- Paso 1: Especialidad y Profesional -->
            <div v-if="step === 1" class="space-y-6 flex-grow">
                <div class="field">
                    <label class="block text-sm font-semibold mb-2 text-slate-655">1. Seleccione Especialidad Médica</label>
                    <select v-model="selectedSpecialty" class="w-full bg-slate-50 border border-slate-300 text-slate-800 rounded-xl p-3.5 focus:border-blue-500 focus:outline-none font-medium">
                        <option value="" disabled>-- Seleccione Especialidad --</option>
                        <option v-for="sp in specialties" :key="sp" :value="sp">{{ sp }}</option>
                    </select>
                </div>

                <div class="field" v-if="selectedSpecialty">
                    <label class="block text-sm font-semibold mb-2 text-slate-655">2. Seleccione el Profesional</label>
                    <div class="grid grid-cols-1 gap-3">
                        <div
                            v-for="doc in filteredDoctors"
                            :key="doc.id"
                            @click="selectedDoctorId = doc.id"
                            class="flex items-center justify-between p-4 rounded-xl border cursor-pointer transition-all bg-slate-50/50 hover:bg-slate-50"
                            :class="selectedDoctorId === doc.id ? 'border-blue-500 ring-1 ring-blue-500 bg-blue-500/5' : 'border-slate-200'"
                        >
                            <div class="flex items-center gap-3">
                                <Avatar icon="pi pi-user" shape="circle" class="bg-blue-600/10 text-blue-600" />
                                <div>
                                    <h5 class="text-sm font-bold text-slate-800 m-0">{{ doc.name }}</h5>
                                    <p class="text-[10px] text-slate-450 uppercase font-bold tracking-wide mt-0.5">{{ doc.specialty }}</p>
                                </div>
                            </div>
                            <RadioButton id="doc.id" name="doctor" :value="doc.id" v-model="selectedDoctorId" />
                        </div>
                    </div>
                </div>
            </div>

            <!-- Paso 2: Fecha y Hora -->
            <div v-if="step === 2" class="space-y-6 flex-grow">
                <div class="field">
                    <label for="date-selector" class="block text-sm font-semibold mb-2 text-slate-655">1. Seleccione Fecha de la Cita</label>
                    <input id="date-selector" type="date" v-model="selectedDate" class="w-full bg-slate-50 border border-slate-300 text-slate-800 rounded-xl p-3 focus:border-blue-500 focus:outline-none font-medium" />
                </div>

                <div class="field" v-if="selectedDate">
                    <label class="block text-sm font-semibold mb-2 text-slate-655">2. Horarios Disponibles para este Día</label>
                    <div class="grid grid-cols-3 gap-2" v-if="availableTimeSlots.length > 0">
                        <button
                            v-for="slot in availableTimeSlots"
                            :key="slot"
                            type="button"
                            @click="selectedTimeSlot = slot"
                            class="p-2.5 rounded-lg border text-xs font-mono font-bold transition-all"
                            :class="selectedTimeSlot === slot ? 'bg-blue-600 border-blue-600 text-white shadow-sm' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'"
                        >
                            {{ slot }}
                        </button>
                    </div>

                    <div v-else class="text-center py-8 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                        <i class="pi pi-exclamation-triangle text-slate-400 text-xl mb-1 block"></i>
                        <span class="text-xs text-slate-500">No hay turnos disponibles para este profesional en la fecha seleccionada.</span>
                    </div>
                </div>
            </div>

            <!-- Paso 3: Formulario Demográfico -->
            <div v-if="step === 3" class="space-y-4 flex-grow">
                <div class="bg-blue-600/5 border border-blue-500/10 p-4 rounded-2xl text-blue-700 text-xs flex flex-col gap-1.5 mb-2 font-semibold">
                    <div>
                        Profesional: <strong class="text-slate-800">{{ getDoctorName(selectedDoctorId) }}</strong>
                    </div>
                    <div>
                        Horario: <strong class="text-slate-800">{{ selectedDate }} a las {{ selectedTimeSlot }}</strong>
                    </div>
                </div>

                <div class="grid grid-cols-2 gap-4">
                    <div class="field">
                        <label for="identifier" class="block text-xs font-semibold mb-1 text-slate-600">Documento de Identidad *</label>
                        <InputText id="identifier" v-model="patientForm.identifier" placeholder="Cédula" class="bg-slate-50/50 border-slate-300" required />
                    </div>
                    <div class="field">
                        <label for="birthDate" class="block text-xs font-semibold mb-1 text-slate-600">Fecha Nacimiento *</label>
                        <input id="birthDate" type="date" v-model="patientForm.birthDate" class="w-full bg-slate-50/50 border border-slate-300 text-slate-800 rounded-lg p-2 focus:outline-none" required />
                    </div>
                </div>

                <div class="grid grid-cols-2 gap-4">
                    <div class="field">
                        <label for="firstName" class="block text-xs font-semibold mb-1 text-slate-600">Nombres *</label>
                        <InputText id="firstName" v-model="patientForm.firstName" class="bg-slate-50/50 border-slate-300" required />
                    </div>
                    <div class="field">
                        <label for="lastName" class="block text-xs font-semibold mb-1 text-slate-600">Apellidos *</label>
                        <InputText id="lastName" v-model="patientForm.lastName" class="bg-slate-50/50 border-slate-300" required />
                    </div>
                </div>

                <div class="grid grid-cols-2 gap-4">
                    <div class="field">
                        <label for="gender" class="block text-xs font-semibold mb-1 text-slate-600">Género Administrativo</label>
                        <select id="gender" v-model="patientForm.gender" class="w-full bg-white border border-slate-300 text-slate-800 rounded-lg p-2 focus:outline-none">
                            <option value="MALE">Masculino</option>
                            <option value="FEMALE">Femenino</option>
                            <option value="OTHER">Otro</option>
                        </select>
                    </div>
                    <div class="field">
                        <label for="phone" class="block text-xs font-semibold mb-1 text-slate-600">Teléfono</label>
                        <InputText id="phone" v-model="patientForm.phone" class="bg-slate-50/50 border-slate-300" />
                    </div>
                </div>

                <div class="field">
                    <label for="email" class="block text-xs font-semibold mb-1 text-slate-600">Correo Electrónico</label>
                    <InputText id="email" type="email" v-model="patientForm.email" class="bg-slate-50/50 border-slate-300" />
                </div>

                <div class="grid grid-cols-2 gap-4">
                    <div class="field">
                        <label for="eps" class="block text-xs font-semibold mb-1 text-slate-600">Aseguramiento (EPS)</label>
                        <select id="eps" v-model="patientForm.epsId" class="w-full bg-white border border-slate-300 text-slate-800 rounded-lg p-2 focus:outline-none">
                            <option v-for="eps in epsList" :key="eps.id" :value="eps.id">{{ eps.name }}</option>
                        </select>
                    </div>
                    <div class="field">
                        <label for="regime" class="block text-xs font-semibold mb-1 text-slate-600">Régimen</label>
                        <select id="regime" v-model="patientForm.regime" class="w-full bg-white border border-slate-300 text-slate-800 rounded-lg p-2 focus:outline-none">
                            <option v-for="r in regimes" :key="r" :value="r">{{ r }}</option>
                        </select>
                    </div>
                </div>
            </div>

            <!-- Paso 4: Confirmado -->
            <div v-if="step === 4 && confirmedAppointment" class="text-center space-y-6 flex-grow flex flex-col justify-center py-6">
                <div class="w-16 h-16 bg-green-500/10 border border-green-500/20 text-green-600 rounded-full flex items-center justify-center mx-auto mb-2 text-2xl">
                    <i class="pi pi-check-circle"></i>
                </div>

                <div>
                    <h3 class="text-xl font-bold text-slate-800">¡Cita Agendada Exitosamente!</h3>
                    <p class="text-xs text-slate-450 mt-1">Guarde los detalles de su reservación médica.</p>
                </div>

                <div class="bg-slate-50 border border-slate-150 rounded-2xl p-5 text-left max-w-sm mx-auto space-y-3">
                    <div class="flex justify-between pb-2 border-b border-slate-200">
                        <span class="text-xs font-bold text-slate-400">SEDE</span>
                        <span class="text-xs font-extrabold text-blue-600 uppercase">{{ clinicName }}</span>
                    </div>
                    <div>
                        <span class="text-[9px] text-slate-450 block uppercase font-bold">Paciente</span>
                        <span class="text-xs font-bold text-slate-700">{{ confirmedAppointment.patientName }} (CC. {{ confirmedAppointment.patientId }})</span>
                    </div>
                    <div>
                        <span class="text-[9px] text-slate-450 block uppercase font-bold">Médico / Especialidad</span>
                        <span class="text-xs font-bold text-slate-700">{{ confirmedAppointment.doctorName }} - {{ confirmedAppointment.specialty }}</span>
                    </div>
                    <div class="grid grid-cols-2 gap-2">
                        <div>
                            <span class="text-[9px] text-slate-450 block uppercase font-bold">Fecha</span>
                            <span class="text-xs font-bold text-slate-700">{{ selectedDate }}</span>
                        </div>
                        <div>
                            <span class="text-[9px] text-slate-450 block uppercase font-bold">Hora</span>
                            <span class="text-xs font-bold text-blue-700 font-mono">{{ selectedTimeSlot }}</span>
                        </div>
                    </div>
                    <div class="pt-2 border-t border-slate-200 flex justify-between items-center text-[10px] text-slate-400">
                        <span>CÓDIGO CONFIRMACIÓN:</span>
                        <strong class="font-mono text-slate-700 text-xs">{{ confirmedAppointment.id.toUpperCase() }}</strong>
                    </div>
                </div>

                <p class="text-[10px] text-slate-400 max-w-xs mx-auto">Por favor llegue 15 minutos antes de la hora programada con su documento de identidad y orden médica si aplica.</p>
            </div>

            <!-- Footer Action Buttons -->
            <div class="flex gap-4 justify-between mt-8 border-t border-slate-100 pt-5">
                <Button v-if="step > 1 && step < 4" label="Volver" icon="pi pi-arrow-left" class="p-button-text p-button-secondary text-slate-500 font-bold" @click="prevStep" />

                <div class="flex-grow"></div>

                <Button
                    v-if="step < 3"
                    label="Siguiente Paso"
                    icon="pi pi-arrow-right"
                    iconPos="right"
                    class="p-button bg-blue-600 hover:bg-blue-700 border-blue-600 text-white font-bold px-6 py-3 rounded-xl shadow-md shadow-blue-500/10"
                    @click="nextStep"
                />
                <Button v-else-if="step === 3" label="Confirmar y Agendar" icon="pi pi-check" class="p-button bg-green-600 hover:bg-green-700 border-green-600 text-white font-bold px-6 py-3 rounded-xl shadow-md" @click="bookAppointment" />
                <Button
                    v-else-if="step === 4"
                    label="Agendar Nueva Cita"
                    icon="pi pi-plus"
                    class="p-button bg-blue-600 hover:bg-blue-700 border-blue-600 text-white font-bold px-6 py-3 rounded-xl"
                    @click="
                        step = 1;
                        selectedSpecialty = '';
                        selectedDoctorId = '';
                        selectedDate = '';
                        selectedTimeSlot = '';
                    "
                />
            </div>
        </div>
    </div>
</template>

<style scoped>
.text-blue-655 {
    color: #2563eb;
}
.text-slate-655 {
    color: #475569;
}
.text-slate-450 {
    color: #64748b;
}
.border-slate-150 {
    border-color: #f1f5f9;
}
</style>
