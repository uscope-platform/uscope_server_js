
interface rules_map {
    [index: string]: any;
    operations: {
        [index: string]: any;
        load_application:string,
        load_bitstream:string,
        write_registers:string,
        read_register:string
        compile_program:string,
        apply_program:string,
        clock:string,
        rpu_clock:string,
        rpu_load:string,
        rpu_stop:string,
        rpu_status:string,
        scope_ticket:string,
        hil_debug:string,
        hil_deploy:string,
        hil_emulate:string,
        hil_disassemble:string,
        hil_program_info:string,
        hil_hardware_sim:string,
        hil_select_output:string,
        hil_set_input:string,
        hil_start:string,
        hil_stop:string,
        hil_target:string,
        filter_design:string,
        filter_response:string,
        filter_implement:string
    }
    script: {
        [index: string]: any;
        hash:string,
        load_all:string,
        get:string,
        add:string,
        edit:string,
        delete:string
    },
    bitstream:{
        [index: string]: any;
        hash:string,
        load_all:string,
        get:string,
        add:string,
        edit:string,
        delete:string
    },
    program:{
        [index: string]: any;
        hash:string,
        load_all:string,
        get:string,
        add:string,
        edit:string,
        delete:string
    },
    platform:{
        [index: string]: any;
        add_user:string,
        get_users:string,
        onboarding: string,
        remove_user:string,
        edit_user:string,
        manual_login:string,
        auto_login:string,
        db_dump:string,
        db_restore:string,
        versions:string
    },
    peripheral:{
        [index: string]: any;
        hash: string,
        load_all: string,
        get: string,
        add: string,
        edit: string,
        delete: string
    },
    filter:{
        [index: string]: any;
        hash: string,
        load_all: string,
        get: string,
        add: string,
        edit: string,
        delete: string,
        design:string,
        implement:string,
        get_response: string
    },
    emulator:{
        [index: string]: any;
        hash: string,
        load_all: string,
        get: string,
        add: string,
        edit: string,
        delete: string
        run:string
    },
    application:{
        [index: string]: any;
        hash:string,
        load_all:string,
        get:string,
        add:string,
        edit:string,
        delete:string
    },
    settings:{
        [index: string]: any;
        debugger_option:string;
        debug_level:string,
        hil_address_map:string
    }
}

export let rules : rules_map = {
    operations:{
        load_application:"operator",
        load_bitstream:"user",
        read_register:"operator",
        write_registers:"operator",
        compile_program:"operator",
        apply_program:"operator",
        clock:"operator",
        rpu_clock:"operator",
        rpu_load:"operator",
        rpu_stop:"operator",
        rpu_status:"operator",
        scope_ticket:'operator',
        sampling_frequency:'operator',
        hil_debug:"operator",
        hil_deploy:'operator',
        hil_disassemble:'operator',
        hil_program_info:'operator',
        hil_hardware_sim:'operator',
        hil_emulate:'operator',
        hil_select_output:'operator',
        hil_set_input:'operator',
        hil_start:'operator',
        hil_stop:'operator',
        hil_target:'operator',
        filter_design:'operator',
        filter_implement:'operator',
        filter_response:'operator',
        filter_apply:'operator'
    },
    script:{
        hash:'operator',
        load_all:'operator',
        get:'operator',
        add:'user',
        edit:'user',
        delete:'user'
    },
    bitstream:{
        hash:'operator',
        load_all:'operator',
        get:'admin',
        add:'admin',
        edit:'admin',
        delete:'admin'
    },
    rpu:{
        hash:'operator',
        load_all:'operator',
        get:'user',
        add:'user',
        edit:'user',
        delete:'user'
    },
    program:{
        hash:'operator',
        load_all:'operator',
        get:'operator',
        add:'user',
        edit:'user',
        delete:'user'
    },
    platform:{
        add_user:'admin',
        remove_user:'admin',
        edit_user:'admin',
        get_users:'admin',
        onboarding: 'public',
        manual_login:'public',
        auto_login:'public',
        db_dump:'public',
        db_restore:'public',
        versions:'public'
    },
    peripheral:{
        hash:'operator',
        load_all:'operator',
        get:'operator',
        add:'admin',
        edit:'admin',
        delete:'admin'
    },
    filter:{
        hash:'operator',
        load_all:'operator',
        get:'operator',
        add:'user',
        edit:'user',
        delete:'user',
        implement:"user",
        design:"user",
        get_response:"user"
    },
    emulator:{
        hash:'operator',
        load_all:'operator',
        get:'user',
        add:'user',
        edit:'user',
        delete:'user',
        run:'user'
    },
    application:{
        hash:'operator',
        load_all:'operator',
        get:'operator',
        add:'admin',
        edit:'admin',
        delete:'admin'
    },
    settings:{
        debugger_option:"operator",
        debug_level:'operator',
        hil_address_map:'operator'
    }
}

interface  roles_hierarcy_t {
    [index: string]: number;
    admin: number,
    user:number,
    operator:number,
    public:number
}

export const roles_hierarchy: roles_hierarcy_t = {
    admin: 0,
    user:1,
    operator:2,
    public:99
}
