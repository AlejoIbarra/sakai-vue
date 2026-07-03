<script setup>
import { onMounted, ref } from 'vue';
import { apiClinical, isDemoMode } from '@/service/api';

// Datos de contadores
const totalPatients = ref(0);
const todayEncounters = ref(12);
const activeBedOccupancy = ref(78);
const activeDoctors = ref(6);

// Datos de gráficos
const flowChartData = ref(null);
const flowChartOptions = ref(null);
const regimeChartData = ref(null);
const regimeChartOptions = ref(null);

const recentActivities = ref([
    { id: 1, type: 'patient', icon: 'pi pi-user-plus', color: 'bg-blue-500/10 text-blue-600', title: 'Paciente Registrado', desc: 'Carlos Arturo Gómez registrado en el sistema.', time: 'Hace 10 min' },
    { id: 2, type: 'encounter', icon: 'pi pi-folder-open', color: 'bg-indigo-500/10 text-indigo-600', title: 'Nueva Historia Clínica', desc: 'Dr. Fernando López guardó nota de consulta de María Restrepo.', time: 'Hace 45 min' },
    { id: 3, type: 'alert', icon: 'pi pi-exclamation-triangle', color: 'bg-sky-500/10 text-sky-600', title: 'Alerta de Camas', desc: 'Ocupación en hospitalización general alcanzó el 85%.', time: 'Hace 1 hora' },
    { id: 4, type: 'invite', icon: 'pi pi-envelope', color: 'bg-blue-600/10 text-blue-700', title: 'Invitación Enviada', desc: 'Enviado enlace de registro a la Dra. Helena Bermúdez (Pediatra).', time: 'Hace 3 horas' }
]);

const fetchStats = async () => {
    try {
        if (isDemoMode()) {
            totalPatients.value = 148;
            return;
        }

        const response = await apiClinical.get('/patients');
        if (response.data) {
            totalPatients.value = response.data.length;
        }
    } catch (error) {
        console.error('Error fetching clinical stats:', error);
        totalPatients.value = 45;
    }
};

const initCharts = () => {
    const documentStyle = getComputedStyle(document.documentElement);
    const textColor = documentStyle.getPropertyValue('--text-color') || '#334155';
    const textColorSecondary = documentStyle.getPropertyValue('--text-color-secondary') || '#64748b';
    const surfaceBorder = documentStyle.getPropertyValue('--surface-border') || '#e2e8f0';

    // Gráfico 1: Flujo semanal de pacientes (Shades of clinical blue)
    flowChartData.value = {
        labels: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'],
        datasets: [
            {
                label: 'Consultas Realizadas',
                data: [15, 22, 18, 30, 26, 12, 4],
                fill: true,
                borderColor: '#2563eb', // Royal Blue
                backgroundColor: 'rgba(37, 99, 235, 0.08)',
                tension: 0.4
            },
            {
                label: 'Urgencias Atendidas',
                data: [8, 12, 14, 9, 15, 19, 11],
                fill: true,
                borderColor: '#06b6d4', // Cyan
                backgroundColor: 'rgba(6, 182, 212, 0.08)',
                tension: 0.4
            }
        ]
    };

    flowChartOptions.value = {
        maintainAspectRatio: false,
        plugins: {
            legend: {
                labels: {
                    color: textColor
                }
            }
        },
        scales: {
            x: {
                ticks: {
                    color: textColorSecondary
                },
                grid: {
                    color: surfaceBorder,
                    drawBorder: false
                }
            },
            y: {
                ticks: {
                    color: textColorSecondary
                },
                grid: {
                    color: surfaceBorder,
                    drawBorder: false
                }
            }
        }
    };

    // Gráfico 2: Distribución por régimen (Shades of clinical blue)
    regimeChartData.value = {
        labels: ['Contributivo', 'Subsidiado', 'Particular', 'Especial'],
        datasets: [
            {
                data: [55, 30, 10, 5],
                backgroundColor: ['#1d4ed8', '#3b82f6', '#60a5fa', '#93c5fd'],
                hoverBackgroundColor: ['#1e40af', '#2563eb', '#3b82f6', '#bfdbfe']
            }
        ]
    };

    regimeChartOptions.value = {
        maintainAspectRatio: false,
        plugins: {
            legend: {
                position: 'bottom',
                labels: {
                    usePointStyle: true,
                    color: textColor
                }
            }
        }
    };
};

onMounted(() => {
    fetchStats();
    initCharts();
});
</script>

<template>
    <div class="grid grid-cols-12 gap-6">
        <!-- KPI Card 1: Patients (Blue Theme) -->
        <div class="col-span-12 sm:col-span-6 lg:col-span-3">
            <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
                <div>
                    <span class="text-xs text-slate-400 font-bold uppercase tracking-wider block">Pacientes Totales</span>
                    <h3 class="text-3xl font-extrabold text-slate-800 mt-1">{{ totalPatients }}</h3>
                    <span class="text-blue-600 text-xs font-bold mt-1 inline-flex items-center gap-1"> <i class="pi pi-arrow-up-right"></i> +4.5% este mes </span>
                </div>
                <div class="w-12 h-12 rounded-xl bg-blue-600/10 border border-blue-500/20 text-blue-600 flex items-center justify-center">
                    <i class="pi pi-users text-2xl"></i>
                </div>
            </div>
        </div>

        <!-- KPI Card 2: Encounters (Blue-Indigo Theme) -->
        <div class="col-span-12 sm:col-span-6 lg:col-span-3">
            <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
                <div>
                    <span class="text-xs text-slate-400 font-bold uppercase tracking-wider block">Consultas Hoy</span>
                    <h3 class="text-3xl font-extrabold text-slate-800 mt-1">{{ todayEncounters }}</h3>
                    <span class="text-indigo-600 text-xs font-bold mt-1 inline-flex items-center gap-1"> <i class="pi pi-calendar"></i> Agenda completa </span>
                </div>
                <div class="w-12 h-12 rounded-xl bg-indigo-600/10 border border-indigo-500/20 text-indigo-600 flex items-center justify-center">
                    <i class="pi pi-book text-2xl"></i>
                </div>
            </div>
        </div>

        <!-- KPI Card 3: Bed Occupancy (Blue-Sky Theme) -->
        <div class="col-span-12 sm:col-span-6 lg:col-span-3">
            <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
                <div>
                    <span class="text-xs text-slate-400 font-bold uppercase tracking-wider block">Ocupación Camas</span>
                    <h3 class="text-3xl font-extrabold text-slate-800 mt-1">{{ activeBedOccupancy }}%</h3>
                    <span class="text-sky-600 text-xs font-bold mt-1 inline-flex items-center gap-1"> <i class="pi pi-info-circle"></i> Nivel medio-alto </span>
                </div>
                <div class="w-12 h-12 rounded-xl bg-sky-600/10 border border-sky-500/20 text-sky-600 flex items-center justify-center">
                    <i class="pi pi-home text-2xl"></i>
                </div>
            </div>
        </div>

        <!-- KPI Card 4: Doctors (Blue-Cyan Theme) -->
        <div class="col-span-12 sm:col-span-6 lg:col-span-3">
            <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
                <div>
                    <span class="text-xs text-slate-400 font-bold uppercase tracking-wider block">Médicos de Turno</span>
                    <h3 class="text-3xl font-extrabold text-slate-800 mt-1">{{ activeDoctors }}</h3>
                    <span class="text-cyan-600 text-xs font-bold mt-1 inline-flex items-center gap-1"> <i class="pi pi-check-circle"></i> Disponibilidad OK </span>
                </div>
                <div class="w-12 h-12 rounded-xl bg-cyan-600/10 border border-cyan-500/20 text-cyan-600 flex items-center justify-center">
                    <i class="pi pi-user-plus text-2xl"></i>
                </div>
            </div>
        </div>

        <!-- Quick actions / Links (Shades of Blue) -->
        <div class="col-span-12">
            <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <div class="font-extrabold text-slate-800 text-base mb-4 tracking-tight">Accesos Rápidos Clínicos</div>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <router-link to="/clinical/patients" class="flex items-center gap-3 p-4 rounded-xl border border-blue-500/20 bg-blue-50/50 hover:bg-blue-100/50 transition-colors text-blue-700 font-bold text-sm">
                        <i class="pi pi-user-plus text-lg"></i>
                        <span>Ingresar Nuevo Paciente</span>
                    </router-link>

                    <router-link to="/clinical/records" class="flex items-center gap-3 p-4 rounded-xl border border-indigo-500/20 bg-indigo-50/50 hover:bg-indigo-100/50 transition-colors text-indigo-700 font-bold text-sm">
                        <i class="pi pi-file-edit text-lg"></i>
                        <span>Crear Historia / Consulta</span>
                    </router-link>

                    <router-link to="/clinical/invitations" class="flex items-center gap-3 p-4 rounded-xl border border-sky-500/20 bg-sky-50/50 hover:bg-sky-100/50 transition-colors text-sky-700 font-bold text-sm">
                        <i class="pi pi-send text-lg"></i>
                        <span>Invitar Profesional Médico</span>
                    </router-link>
                </div>
            </div>
        </div>

        <!-- Flow chart (Blue based) -->
        <div class="col-span-12 xl:col-span-8">
            <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <div class="font-bold text-slate-800 text-base mb-6 tracking-tight">Flujo Clínico Semanal (Consultas vs. Urgencias)</div>
                <div class="h-[320px]">
                    <Chart type="line" :data="flowChartData" :options="flowChartOptions" class="h-full"></Chart>
                </div>
            </div>
        </div>

        <!-- Regime distribution chart (Blue based) -->
        <div class="col-span-12 xl:col-span-4">
            <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col h-full">
                <div class="font-bold text-slate-800 text-base mb-6 tracking-tight">Distribución por Régimen (EPS)</div>
                <div class="h-[250px] flex-grow relative flex items-center justify-center">
                    <Chart type="doughnut" :data="regimeChartData" :options="regimeChartOptions" class="h-full w-full"></Chart>
                </div>
            </div>
        </div>

        <!-- Recent Activities list -->
        <div class="col-span-12">
            <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <div class="font-bold text-slate-800 text-base mb-4 tracking-tight">Actividad y Alertas de la Clínica</div>
                <div class="divide-y divide-slate-100">
                    <div v-for="act in recentActivities" :key="act.id" class="py-4 flex items-start gap-4 transition-colors hover:bg-slate-50 rounded-xl px-2">
                        <div class="w-9 h-9 rounded-lg flex items-center justify-center shrink-0" :class="act.color">
                            <i :class="act.icon"></i>
                        </div>
                        <div class="flex-grow min-w-0">
                            <h5 class="text-sm font-bold text-slate-800">{{ act.title }}</h5>
                            <p class="text-xs text-slate-500 mt-0.5">{{ act.desc }}</p>
                        </div>
                        <span class="text-[10px] text-slate-400 font-bold shrink-0">{{ act.time }}</span>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>
