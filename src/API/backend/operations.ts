import {
    bitstream_model, acquisition_status, channel_statuses, clock_info,
    programs_info, scope_address, select_hil_output, set_hil_inputs,
    status_object, hil_debug_model, emulator_model, read_data_response,
    register_write_model, rpu_model
} from "#models";
import {randomBytes} from "crypto";
import {hw_interface} from "#hw";
import {database} from "#database";

export class OperationsBackend {
    private hw_if: hw_interface;
    public db: database;

    constructor(db: database, hw: hw_interface) {
        this.hw_if = hw;
        this.db = db;
    }

    public async load_application(bit:bitstream_model) {
        return await this.hw_if.load_bitstream(bit.data);
    }

    public async read_register(addr:number) : Promise<number> {
        return await this.hw_if.read_register(addr);
    }

    public async write_register(reg:register_write_model) : Promise<any> {
        return await this.hw_if.write_register(reg);
    }


    /// Registers on the driver a one time ticket for the scope websocket, which the client connects to directly
    public async create_scope_ticket(role:string): Promise<{ticket:string, ttl:number}>{
        const ttl = 60;
        const ticket = randomBytes(32).toString("hex");
        await this.hw_if.add_scope_ticket(ticket, role, ttl);
        return {ticket: ticket, ttl: ttl};
    }

    public async hil_select_output(out:select_hil_output): Promise<any>{
        return this.hw_if.select_output(out);
    }

    public async hil_set_input(input:set_hil_inputs): Promise<any>{
        return this.hw_if.set_input(input);
    }

    public async get_hil_target(): Promise<any>{
        return this.hw_if.get_hil_target();
    }

    public async set_hil_target(target: string): Promise<any>{
        return this.hw_if.set_hil_target(target);
    }

    public async hil_start(): Promise<any>{
        return this.hw_if.start_hil();
    }

    public async hil_stop(): Promise<any>{
        return this.hw_if.stop_hil();
    }

    public async hil_disassemble(hil:emulator_model): Promise<any>{
        return this.hw_if.hil_disassemble(hil);
    }

    public async hil_program_info(hil:emulator_model): Promise<any>{
        return this.hw_if.hil_program_info(hil);
    }

    public async hil_deploy(hil:emulator_model): Promise<any>{
        return this.hw_if.deploy_hil(hil);
    }

    public async hil_hardware_sim(hil:emulator_model): Promise<any>{
        return this.hw_if.hil_hardware_sim(hil);
    }

    public async get_version(component:string): Promise<string> {
        return this.hw_if.get_version(component);
    }

    public async get_sampling_frequency() : Promise<number> {
        return this.hw_if.get_sampling_frequency();
    }

    public async hil_debug(command: hil_debug_model) : Promise<any> {
        return this.hw_if.debug_hil(command);
    }

    public async hil_emulate(hil:emulator_model): Promise<any>{
        return this.hw_if.emulate_hil(hil);
    }

    public async get_clocks(): Promise<any>{
        let ret : number[] = [];
        for(let i = 0; i<4; i++){
            ret.push(await this.hw_if.get_clock(i, true));
        }
        return ret;
    }

    public async set_clock(info:clock_info): Promise<any>{
        return this.hw_if.set_clock(info);
    }

    public async get_rpu_clock(): Promise<number>{
        return await this.hw_if.get_rpu_clock();
    }

    public async set_rpu_clock(value:number): Promise<any>{
        return this.hw_if.set_rpu_clock(value);
    }

    /// Loads a stored RPU program on the core it is stored for and starts it
    public async rpu_load_program(prog:rpu_model): Promise<any> {
        return await this.hw_if.rpu_load_program(prog.core, Buffer.from(prog.data));
    }

    public async rpu_stop(core:number): Promise<any> {
        return await this.hw_if.rpu_stop(core);
    }

    public async rpu_status(core:number): Promise<string> {
        return await this.hw_if.rpu_status(core);
    }

    public async compile_program(prog:programs_info) : Promise<any> {
        return await this.hw_if.compile_program(prog);
    }

    public async apply_program(prog:programs_info) : Promise<any> {
        let p_obj =await this.db.programs.get_program(prog.id)

        if(prog.hash === p_obj.cached_bin_version){
            return this.hw_if.apply_program(p_obj.hex, prog.core_address);
        } else {
            let bin = await this.hw_if.compile_program(prog);
            if(bin.status ==="error"){
                return {status:"failed", error:bin.error}
            }
            await this.hw_if.apply_program(bin.hex, prog.core_address);
            await this.db.programs.update_program_field(prog.id, "hex", bin.hex);
            await this.db.programs.update_program_field(prog.id, "cached_bin_version", prog.hash);
        }
    }

}
