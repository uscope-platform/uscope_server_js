import {
    acquisition_status, channel_statuses, clock_info, hil_address_map, scope_address,
    select_hil_output, set_hil_inputs, status_object, read_data_response, debugger_option
} from "#models";
import {commands} from ".";
import {Socket} from "node:net";
import {pack, unpack} from "msgpackr";


export class hw_interface {
    private host: string;
    private port: number;

    constructor(host: string, port: number) {
        this.host = host;
        this.port = port;
    }

    public async close()  {

    }

    private async read_n_bytes(socket: Socket, n: number) : Promise<Buffer>{
        return new Promise((resolve) => {
            let buffer = Buffer.alloc(0);
            const onData = () => {
                const chunk = socket.read(n - buffer.length);
                if (chunk) {
                    buffer = Buffer.concat([buffer, chunk]);
                    if (buffer.length >= n) {
                        socket.off('readable', onData);
                        resolve(buffer);
                    }
                }
            };
            socket.on('readable', onData);
        });
    }

    private async send_command(command:string, args:any): Promise<any> {
        let socket = new Socket();
        await new Promise((resolve, reject) => {
            socket.connect(this.port, this.host, ()=>{
                resolve("")
            });
            socket.on('error', reject);
        });

        let command_obj = {"cmd": command, "args": args}
        let raw_command = pack(command_obj)
        let raw_length = Buffer.alloc(4);
        raw_length.writeUInt32LE( raw_command.length)

        socket.write(raw_length);
        let ack = await this.read_n_bytes(socket, 1);
        if(ack[0] != 107){
            console.log("NACK RECEIVED WHEN SENDING " + command_obj);
        }
        socket.write(raw_command);
        let raw_resp_size = await this.read_n_bytes(socket, 4);
        let resp_size = raw_resp_size.readUint32LE(0);
        socket.write("k");
        let raw_resp = await this.read_n_bytes(socket, resp_size);
        socket.end();
        let resp = unpack(raw_resp).body;
        if(resp.response_code != 1){
            // some driver errors carry only a response code, still report something readable
            throw resp.data ?? `Driver error while executing ${command} (response code ${resp.response_code})`;
        } else{
            return resp.data;
        }
    }

    public async get_debug_level(): Promise<string>{
        return await this.send_command(commands.platform.get_debug_level, {})
    }

    /// The value of an option of the debugger of the emulations, like multichannel_debug
    public async get_debugger_option(name:string): Promise<any>{
        return await this.send_command(commands.core.get_debugger_option, {name: name});
    }

    public async set_debugger_option(option: debugger_option): Promise<any>{
        return await this.send_command(commands.core.set_debugger_option, {name: option.name, value: option.value});
    }


    /// What the HIL commands and the scope data are for: the "hardware" or the "emulator" that runs in the driver
    public async get_hil_target(): Promise<string>{
        return await this.send_command(commands.core.get_hil_target, {});
    }

    public async set_hil_target(target: string){
        return await this.send_command(commands.core.set_hil_target, {target: target});
    }


    public async get_sampling_frequency(): Promise<number>{
        return await this.send_command(commands.scope.get_sampling_frequency, {});
    }

    public async get_version(component:string): Promise<string>{
        return await this.send_command(commands.platform.get_version, component);
    }

    public async set_debug_level(level:string){
        return await this.send_command(commands.platform.set_debug_level, level);
    }

    public async load_bitstream(bit:Buffer){
        let bit_string = bit.toString("base64")
        return await this.send_command(commands.control.load_bitstream,bit_string);
    }


    public async add_scope_ticket(ticket:string, role:string, ttl:number){
        return await this.send_command(commands.scope.scope_ticket_add, {ticket: ticket, role: role, ttl: ttl});
    }

    public async read_register(address:number): Promise<number>{
        return  await this.send_command(commands.control.register_read, address);
    }
    public async write_register(write_obj:object){
        return await this.send_command(commands.control.register_write, write_obj);
    }


    public async set_hil_address_map(addr_map:hil_address_map){
        return await this.send_command(commands.core.set_hil_address_map, addr_map);
    }

    public async get_hil_address_map(): Promise<hil_address_map>{
        let map = <hil_address_map>await this.send_command(commands.core.get_hil_address_map, {});

        map.bases.cores_inputs = Number(map.bases.cores_inputs);
        map.bases.cores_control = Number(map.bases.cores_control);
        map.bases.controller = Number(map.bases.controller);
        map.bases.hil_control = Number(map.bases.hil_control);
        map.bases.scope_mux = Number(map.bases.scope_mux);
        map.bases.cores_rom = Number(map.bases.cores_rom);
        map.bases.waveform_generator = Number(map.bases.waveform_generator);
        map.bases.noise_generator = Number(map.bases.noise_generator);

        map.offsets.hil_tb = Number(map.offsets.hil_tb);
        map.offsets.controller = Number(map.offsets.controller);
        map.offsets.dma = Number(map.offsets.dma);
        map.offsets.cores_rom = Number(map.offsets.cores_rom);
        map.offsets.cores_inputs = Number(map.offsets.cores_inputs);
        map.offsets.cores_control = Number(map.offsets.cores_control);

        return map;
    }

    public async start_hil(){
        return await this.send_command(commands.core.hil_start, {});
    }

    public async stop_hil(){
        return await this.send_command(commands.core.hil_stop, {});
    }

    public async set_clock(info:clock_info) {
        return await this.send_command(commands.platform.set_pl_clock, info);
    }

    public async get_clock(id:number, is_primary: boolean) : Promise<number>{
        return await this.send_command(commands.platform.get_clock,{is_primary:is_primary, id:id});
    }

    public async set_rpu_clock(value: number) {
        return await this.send_command(commands.platform.set_rpu_clock, {value: value});
    }

    public async get_rpu_clock() : Promise<number>{
        return await this.send_command(commands.platform.get_rpu_clock,{});
    }

    /// Loads an ELF program on an RPU core (0 or 1) and starts it, a core that is not offline is stopped first.
    /// There is no plain start: a stopped core is restarted by loading its program again
    public async rpu_load_program(core: number, program: Buffer) {
        return await this.send_command(commands.rpu.rpu_load_program, {core: core, program: program.toString("base64")});
    }

    public async rpu_stop(core: number) {
        return await this.send_command(commands.rpu.rpu_stop, {core: core});
    }

    /// The remoteproc state of the core: offline, running, crashed, ...
    public async rpu_status(core: number) : Promise<string> {
        return await this.send_command(commands.rpu.rpu_status, {core: core});
    }

    public async compile_program(program:object){
        return await this.send_command(commands.core.compile_program, program);
    }

    public async apply_program(program:number[], core_address:number){
        return await this.send_command(commands.core.apply_program, {address: core_address, program: program})
    }

    public async debug_hil(command:object){
        return await this.send_command(commands.core.hil_debug, command);
    }

    public async emulate_hil(spec:object){
        return await this.send_command(commands.core.emulate_hil, spec);
    }

    public async deploy_hil(spec:object){
        return await this.send_command(commands.core.deploy_hil, spec);
    }

    public async hil_hardware_sim(spec:object){
        return await this.send_command(commands.core.hil_hardware_sim, spec);
    }

    public async hil_disassemble(spec:object){
        return await this.send_command(commands.core.hil_disassemble, spec);
    }

    public async hil_program_info(spec:object){
        return await this.send_command(commands.core.hil_program_info, spec);
    }

    public async select_output(out:select_hil_output){
        return await this.send_command(commands.core.hil_select_out, out);
    }

    public async set_input(in_obj:set_hil_inputs){
        return await this.send_command(commands.core.hil_set_in, in_obj)
    }

    public async apply_filter(taps:number[], filter_address:number){
        return await this.send_command(commands.control.apply_filter, {address:filter_address, taps:taps});
    }


}