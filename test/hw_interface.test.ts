import {hw_interface} from "#hw";
import {expect} from "@jest/globals"
import {programs_info, select_hil_output, set_hil_inputs} from "#models";

describe('Hardware interface test', () => {

    let hw = new hw_interface("localhost", 6666);


    afterAll(async () =>{
        await hw.close();
    })



    test('get version', async () => {
        let resp = await hw.get_version("driver");
        expect(typeof resp).toBe('string')
        expect(resp).toHaveLength(7);
    });


    test('get debug level', async () => {
        let resp = await hw.get_debug_level();
        expect(resp).toStrictEqual("minimal")
    });

    test('set debug level', async () => {
        let resp = await hw.set_debug_level("debug");
        expect(resp).toBeUndefined();
        await hw.set_debug_level("minimal");
    });


    test('load bitstream', async () => {
        let buf = Buffer.from("test_bitstream");
        let resp = await hw.load_bitstream(buf);
        expect(resp).toBeUndefined();
    });


    test('read register', async () => {

        let resp = await hw.read_register(0x443c00200);
        expect(typeof resp).toBe('number');
    });


    test('write register', async () => {
        let reg =  {
            address: 0x443c00000,
            proxy_address: 0,
            proxy_type: "",
            type: "direct",
            value: 8123
        };
        let resp = await hw.write_register(reg);
        expect(resp).toBeUndefined();
    });

    test('set hil address map', async () => {

        let a_map = {
            bases: {
                controller: 0x443c00000,
                cores_control: 0x443c10000,
                cores_inputs: 8192,
                cores_rom:  0x443c20000,
                noise_generator:    0x443c70000,
                waveform_generator: 0x443c90000,
                hil_control:  0x443c30000,
                scope_mux:  0x443c40000
            },
            offsets: {
                controller: 4096,
                cores_control: 65536,
                cores_inputs: 4096,
                cores_rom: 268435456,
                dma: 4096,
                hil_tb: 0
            }
        };

        let resp = await hw.set_hil_address_map(a_map);
        expect(resp).toBeUndefined();
    });

    test('get hil address map', async () => {

        let a_map = {
            bases: {
                controller: 0x443c00000,
                cores_control: 0x443c10000,
                cores_inputs: 8192,
                cores_rom:  0x443c20000,
                hil_control:  0x443c30000,
                noise_generator:    0x443c70000,
                waveform_generator: 0x443c90000,
                scope_mux:  0x443c40000
            },
            offsets: {
                controller: 4096,
                cores_control: 65536,
                cores_inputs: 4096,
                cores_rom: 268435456,
                dma: 4096,
                hil_tb: 0
            }
        };

        let resp = await hw.get_hil_address_map();
        expect(resp).toStrictEqual(a_map);
    });

    test('start hil', async () => {
        let resp = await hw.start_hil();
        expect(resp).toBeUndefined();
    });

    test('stop hil', async () => {
        let resp = await hw.stop_hil();
        expect(resp).toBeUndefined();
    });

    test('set clock', async () => {
        let resp = await hw.set_clock({
            id:0,
            value:126000000,
            is_primary:true
        });
        expect(resp).toBeUndefined();
    });

    test('get clock', async () => {
        let resp = await hw.get_clock(0, true);
        expect(resp).toBe(126000000);
    });

    test('set rpu clock', async () => {
        let resp = await hw.set_rpu_clock(400000000);
        expect(resp).toBeUndefined();
    });

    test('get rpu clock', async () => {
        let resp = await hw.get_rpu_clock();
        expect(resp).toBe(400000000);
        await hw.set_rpu_clock(500000000);
    });

    test('set rpu clock out of range', async () => {
        await expect(hw.set_rpu_clock(600000000)).rejects.toBeDefined();
    });

    // needs the mock module fake R5 cores and a writable /lib/firmware/uscope
    test('rpu load program', async () => {
        let program = Buffer.concat([Buffer.from([0x7f, 0x45, 0x4c, 0x46]), Buffer.alloc(1020, 0xa5)]);
        let resp = await hw.rpu_load_program(0, program);
        expect(resp).toBeUndefined();
        expect(await hw.rpu_status(0)).toBe("running");
    });

    test('rpu stop', async () => {
        await hw.rpu_stop(0);
        expect(await hw.rpu_status(0)).toBe("offline");
    });

    test('rpu reload stopped core', async () => {
        let program = Buffer.concat([Buffer.from([0x7f, 0x45, 0x4c, 0x46]), Buffer.alloc(60, 0xa5)]);
        await hw.rpu_load_program(0, program);
        expect(await hw.rpu_status(0)).toBe("running");
        await hw.rpu_stop(0);
    });

    test('rpu load invalid program', async () => {
        await expect(hw.rpu_load_program(0, Buffer.from("not an elf"))).rejects.toMatch(/not an ELF/);
    });



    test('compile program error', async () => {
        let prog :programs_info= {
            id:1,
            headers:[],
            type:"C",
            core_address:0x443c00000,
            hash:"21324",
            content:"void main(){float a; float b; float c; casde = a+2ab;}",
            io:[
                {name:"a",associated_io:"a", address:1, type:"input", common_io:false},
                {name:"b",associated_io:"b", address:2, type:"input", common_io:false},
                {name:"c",associated_io:"c", address:3, type:"output", common_io:false},
            ]
        }
        let resp = await hw.compile_program(prog);
        expect(resp).toStrictEqual({
            error: "[1:51] extraneous input 'ab' expecting ';'",
            status: "error"
        });
    });



    test('apply program', async () => {
        let resp = await hw.apply_program([131073, 12, 12, 12, 397345, 12], 0x500000000);
        expect(resp).toBeUndefined();
    });


    test('add scope ticket', async () => {
        let resp = await hw.add_scope_ticket("0123456789abcdef0123456789abcdef", "operator", 60);
        expect(resp).toBeUndefined();
    });

    test('deploy_hil', async () => {
        let hil = {
            version:2,
            cores: [
                {
                    id: "test",
                    order: 1,
                    inputs: [],
                    outputs: [
                        {
                            name: "out",
                            metadata:{
                                type: "float",
                                width:32,
                                signed:true,
                                common_io:false
                            },
                            is_vector: false,
                            vector_size: 1
                        }
                    ],
                    memory_init: [
                        {
                            name: "mem",
                            metadata:{
                                type: "float",
                                width:32,
                                signed:true,
                                common_io:false
                            },
                            is_output: true,
                            is_input: false,
                            is_vector: false,
                            vector_size: 1,
                            value: 14
                        },
                        {
                            name: "mem_2",
                            metadata:{
                                type: "integer",
                                width:16,
                                signed:true
                            },
                            is_output: true,
                            is_input: false,
                            is_vector: false,
                            vector_size: 1,
                            value: 12
                        }
                    ],
                    channels: 1,
                    options: {
                        comparators: "reducing",
                        efi_implementation: "none"
                    },
                    program: {
                        content: "int main(){\n  float mem;\n  float mem_2;\n  float out = mem + mem_2;\n}",
                        headers: []
                    },
                    sampling_frequency: 1,
                    deployment: {
                        has_reciprocal: false,
                        control_address: 18316525568,
                        rom_address: 17179869184
                    }
                }
            ],
            interconnect: [],
            emulation_time: 2,
            deployment_mode: false
        }


        await hw.set_hil_address_map({
            bases: {
                controller: 0x443c00000,
                cores_control: 0x443c10000,
                noise_generator:    0x443c70000,
                waveform_generator: 0x443c90000,
                cores_inputs: 8192,
                cores_rom:  0x510000000,
                hil_control:  0x443c30000,
                scope_mux:  0x443c40000
            },
            offsets: {
                controller: 4096,
                cores_control: 65536,
                cores_inputs: 4096,
                cores_rom: 268435456,
                dma: 4096,
                hil_tb: 0
            }
        });
        let resp = await hw.deploy_hil(hil);
        expect(resp).toBeUndefined();
    });

    // the driver knows the sampling frequency only once a HIL is deployed: the LCM of the frequencies of its cores
    test('get sampling frequency', async () => {
        let resp = await hw.get_sampling_frequency();
        expect(resp).toStrictEqual(1);
    });

    test('disassemble hil', async () => {
        let hil = {
            version:2,
            cores: [
                {
                    id: "test",
                    order: 1,
                    inputs: [],
                    outputs: [
                        {
                            name: "out",
                            metadata:{
                                type: "float",
                                width:32,
                                signed:true,
                                common_io:false
                            },
                            is_vector: false,
                            vector_size: 1,
                        }
                    ],
                    memory_init: [
                        {
                            name: "mem",
                            metadata:{
                                type: "float",
                                width:32,
                                signed:true,
                                common_io:false
                            },
                            is_vector: false,
                            vector_size: 1,
                            is_output: true,
                            is_input: false,
                            value: 14
                        },
                        {
                            name: "mem_2",
                            metadata:{
                                type: "integer",
                                width:16,
                                signed:true,
                                common_io: false
                            },
                            is_vector: false,
                            vector_size: 1,
                            is_output: true,
                            is_input: false,
                            value: 12
                        }
                    ],
                    channels: 1,
                    options: {
                        comparators: "reducing",
                        efi_implementation: "none"
                    },
                    program: {
                        content: "int main(){\n  float mem;\n  float mem_2;\n  float out = mem + mem_2;\n}",
                        headers: []
                    },
                    sampling_frequency: 1,
                    deployment: {
                        has_reciprocal: false,
                        control_address: 18316525568,
                        rom_address: 17179869184
                    }
                }
            ],
            interconnect: [],
            emulation_time: 2,
            deployment_mode: false
        }


        let resp = await hw.hil_disassemble(hil);
        expect(resp).toStrictEqual({
            "test": {
                "program": "add r63, r62, r1\nnop\nnop\nnop\nnop\nnop\nnop\nstop\n",
                "common_io_translation_table":[],
                "translation_table": [
                    [1, {"address": 63, "name":"mem"}],
                    [2, {"address": 62, "name":"mem_2"}],
                    [3, {"address": 1 , "name":"out"}]
                ]
            }
        });
    });


    test('program info hil', async () => {
        let hil = {
            version:2,
            cores: [
                {
                    id: "test",
                    order: 1,
                    inputs: [],
                    outputs: [
                        {
                            name: "out",
                            metadata:{
                                type: "float",
                                width:32,
                                signed:true,
                                common_io:false
                            },
                            is_vector: false,
                            vector_size: 1,
                        }
                    ],
                    memory_init: [
                        {
                            name: "mem",
                            metadata:{
                                type: "float",
                                width:32,
                                signed:true,
                                common_io:false
                            },
                            is_vector: false,
                            vector_size: 1,
                            is_output: true,
                            is_input: false,
                            value: 14
                        },
                        {
                            name: "mem_2",
                            metadata:{
                                type: "integer",
                                width:16,
                                signed:true,
                                common_io: false
                            },
                            is_vector: false,
                            vector_size: 1,
                            is_output: true,
                            is_input: false,
                            value: 12
                        }
                    ],
                    channels: 1,
                    options: {
                        comparators: "reducing",
                        efi_implementation: "none"
                    },
                    program: {
                        content: "int main(){\n  float mem;\n  float mem_2;\n  float out = mem + mem_2;\n}",
                        headers: []
                    },
                    sampling_frequency: 1,
                    deployment: {
                        has_reciprocal: false,
                        control_address: 18316525568,
                        rom_address: 17179869184
                    }
                }
            ],
            interconnect: [],
            emulation_time: 2,
            deployment_mode: false
        }


        let resp = await hw.hil_program_info(hil);
        // the add and the six nops that drain the pipeline, the stop and the fixed overhead of the core
        expect(resp).toStrictEqual({
            "test": {
                "fixed_portion": 5,
                "per_channel_portion": 7
            }
        });
    });


    test('emulate hil ', async () => {
        let hil = {
            version:2,
            cores: [
                {
                    id: "test",
                    order: 1,
                    inputs: [
                        {
                            name: "in",
                            is_vector: false,
                            metadata:{
                                type: "float",
                                width:16,
                                signed:true,
                                common_io:false
                            },
                            source: {
                                type: "constant",
                                value: [
                                    0
                                ]
                            }
                        },
                    ],
                    outputs: [
                        {
                            name: "out",
                            metadata:{
                                type: "float",
                                width:32,
                                signed:true,
                                common_io:false
                            },
                            is_vector: false,
                            vector_size: 1,
                        }
                    ],
                    memory_init: [
                        {
                            name: "mem",
                            metadata:{
                                type: "float",
                                width:32,
                                signed:true,
                                common_io:false
                            },
                            is_output: true,
                            is_input: false,
                            is_vector: false,
                            vector_size: 1,
                            value: 14
                        },
                        {
                            name: "mem_2",
                            metadata:{
                                type: "float",
                                width:16,
                                signed:true
                            },
                            is_output: true,
                            is_input: false,
                            is_vector: false,
                            vector_size: 1,
                            value: 12.0
                        }
                    ],
                    channels: 1,
                    options: {
                        comparators: "reducing",
                        efi_implementation: "none"
                    },
                    program: {
                        content: "int main(){\n  float mem, mem_2, in;\n float out = mem + mem_2 + in;\n}",
                        headers: []
                    },
                    sampling_frequency: 1,
                    deployment: {
                        has_reciprocal: false,
                        control_address: 18316525568,
                        rom_address: 17179869184
                    }
                }
            ],
            interconnect: [],
            emulation_time: 2,
            deployment_mode: false
        }


        let resp = await hw.emulate_hil(hil);
        expect(resp).toStrictEqual({
            code: 1,
            duplicates: "",
            results: "{\"test\":{\"error_code\":\"\",\"outputs\":{\"mem\":{\"0\":[[14.0,14.0]]},\"mem_2\":{\"0\":[[12.0,12.0]]},\"out\":{\"0\":[[26.0,26.0]]}}},\"timebase\":[0.0,1.0]}",
            results_valid: true
        });
    });

    test('select output', async () => {
        let out: select_hil_output = {
            channel: 1,
            output: {
                name:"out",
                core:"test",
                channel:0,
            }
        };

        let resp = await hw.select_output(out);
        expect(resp).toBeUndefined();
    });

    test('set_input', async () => {
        let i :set_hil_inputs= {
            name:"in",
            channel:0,
            core:"test",
            value:23414
        };

        let resp = await hw.set_input(i);
        expect(resp).toBeUndefined();
    });



    test('debug_hil', async () => {

        let args = {
            command:"test",
            arguments:{
                id:"core",
                instruction:32
            }

        };

        let resp = await hw.debug_hil(args);
        expect(resp).toStrictEqual("success");

    });

    test('apply_filter', async () => {

        let resp = await hw.apply_filter([12341,1234,1234], 0x443c00000);
        expect(resp).toBeUndefined();
    });

    test('hil hardware sim', async () => {
        let hil = {
            version:2,
            cores: [
                {
                    id: "test",
                    order: 0,
                    inputs: [
                        {
                            name: "input_1",
                            is_vector: false,
                            metadata:{
                                type: "float",
                                width:16,
                                signed:true,
                                common_io:false
                            },
                            source: {
                                type: "constant",
                                value: [
                                    31.2
                                ]
                            }
                        },
                        {
                            name: "input_2",
                            is_vector: false,
                            metadata:{
                                type: "float",
                                width:16,
                                signed:true,
                                common_io:false
                            },
                            source: {
                                type: "constant",
                                value: [
                                    4
                                ]
                            }
                        }
                    ],
                    outputs: [
                        {
                            name: "out",
                            is_vector: false,
                            metadata:{
                                type: "float",
                                width:16,
                                signed:true,
                                common_io:false
                            }
                        }
                    ],
                    memory_init: [],
                    channels: 1,
                    options: {
                        comparators: "reducing",
                        efi_implementation: "none"
                    },
                    program: {
                        content: "int main(){\n  float input_1;\n  float input_2;\n  float out = input_1 + input_2;\n}",
                        headers: []
                    },
                    sampling_frequency: 1,
                    deployment: {
                        has_reciprocal: false,
                        control_address: 18316525568,
                        rom_address: 17179869184
                    }
                }
            ],
            interconnect: [],
            emulation_time: 2,
            deployment_mode: false
        }


        let resp = await hw.hil_hardware_sim(hil);
        expect(resp).toStrictEqual({
            "code": "21743271936:524292\n21743271940:12\n21743271944:196609\n21743271948:65538\n21743271952:131075\n21743271956:12\n21743271960:12\n21743271964:397345\n21743271968:0\n21743271972:0\n21743271976:0\n21743271980:0\n21743271984:0\n21743271988:0\n21743271992:12\n",
            "control": "18316595212:131073\n18316595276:56\n18316595200:1\n18316599308:0\n18316599304:2\n18316599296:1106876826\n18316599308:1\n18316599304:3\n18316599296:1082130432\n18316529668:0\n18316525576:2\n18316525572:100000000\n18316529664:1\n18316591104:11\n18316722176:1\n",
            "inputs": "test.input_1,18316599296,2,0,0\ntest.input_2,18316599296,3,1,0\n",
            "outputs": "2:test.out\n"
        });
    });

});


