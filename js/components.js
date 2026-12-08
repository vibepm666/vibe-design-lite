/**
 * Lite 常用组件橱窗页级脚本（依赖 js/shared.js + assets 控件库）
 * 仅保留橱窗演示接线；combo / tabs / form / dropzone / choice / modal 见 assets/js
 */
(function () {
  function flashFeedback(type, text) {
    if (typeof window.WA_FLASH === "function") {
      window.WA_FLASH(type, text);
      return;
    }
    var kind = type || "info";
    var msg = String(text || "").trim();
    if (!msg) return;
    if (window.WA_MESSAGE && typeof window.WA_MESSAGE[kind] === "function") {
      window.WA_MESSAGE[kind](msg);
    } else if (window.WA_TOAST && typeof window.WA_TOAST[kind] === "function") {
      window.WA_TOAST[kind](msg);
    }
  }

  /* —— 级联演示数据（大区 / 城市 / 区县） —— */
  var kitCascaderOptions = [
    {
      "label": "华东",
      "value": "east",
      "children": [
        {
          "label": "上海",
          "value": "shanghai",
          "children": [
            {
              "label": "黄浦",
              "value": "huangpu"
            },
            {
              "label": "徐汇",
              "value": "xuhui"
            },
            {
              "label": "静安",
              "value": "jingan"
            },
            {
              "label": "浦东",
              "value": "pudong"
            },
            {
              "label": "闵行",
              "value": "minhang"
            },
            {
              "label": "宝山",
              "value": "baoshan"
            },
            {
              "label": "嘉定",
              "value": "jiading"
            },
            {
              "label": "松江",
              "value": "songjiang"
            }
          ]
        },
        {
          "label": "杭州",
          "value": "hangzhou",
          "children": [
            {
              "label": "西湖",
              "value": "xihu"
            },
            {
              "label": "余杭",
              "value": "yuhang"
            },
            {
              "label": "滨江",
              "value": "binjiang"
            },
            {
              "label": "拱墅",
              "value": "gongshu"
            },
            {
              "label": "上城",
              "value": "shangcheng"
            },
            {
              "label": "钱塘",
              "value": "qiantang"
            },
            {
              "label": "临平",
              "value": "linping"
            },
            {
              "label": "萧山",
              "value": "xiaoshan"
            }
          ]
        },
        {
          "label": "南京",
          "value": "nanjing",
          "children": [
            {
              "label": "鼓楼",
              "value": "gulou"
            },
            {
              "label": "玄武",
              "value": "xuanwu"
            },
            {
              "label": "建邺",
              "value": "jianye"
            },
            {
              "label": "秦淮",
              "value": "qinhuai"
            },
            {
              "label": "雨花台",
              "value": "yuhuatai"
            },
            {
              "label": "江宁",
              "value": "jiangning"
            }
          ]
        },
        {
          "label": "苏州",
          "value": "suzhou",
          "children": [
            {
              "label": "姑苏",
              "value": "gusu"
            },
            {
              "label": "工业园区",
              "value": "sip"
            },
            {
              "label": "吴中",
              "value": "wuzhong"
            },
            {
              "label": "相城",
              "value": "xiangcheng"
            },
            {
              "label": "虎丘",
              "value": "huqiu"
            }
          ]
        },
        {
          "label": "合肥",
          "value": "hefei",
          "children": [
            {
              "label": "蜀山",
              "value": "shushan"
            },
            {
              "label": "包河",
              "value": "baohe"
            },
            {
              "label": "瑶海",
              "value": "yaohai"
            },
            {
              "label": "庐阳",
              "value": "luyang"
            }
          ]
        },
        {
          "label": "宁波",
          "value": "ningbo",
          "children": [
            {
              "label": "海曙",
              "value": "haishu"
            },
            {
              "label": "鄞州",
              "value": "yinzhou"
            },
            {
              "label": "江北",
              "value": "jiangbei"
            },
            {
              "label": "镇海",
              "value": "zhenhai"
            }
          ]
        },
        {
          "label": "无锡",
          "value": "wuxi",
          "children": [
            {
              "label": "梁溪",
              "value": "liangxi"
            },
            {
              "label": "滨湖",
              "value": "binhu"
            },
            {
              "label": "新吴",
              "value": "xinwu"
            },
            {
              "label": "惠山",
              "value": "huishan"
            }
          ]
        },
        {
          "label": "温州",
          "value": "wenzhou",
          "children": [
            {
              "label": "鹿城",
              "value": "lucheng"
            },
            {
              "label": "瓯海",
              "value": "ouhai"
            },
            {
              "label": "龙湾",
              "value": "longwan"
            }
          ]
        },
        {
          "label": "嘉兴",
          "value": "jiaxing",
          "children": [
            {
              "label": "南湖",
              "value": "nanhu"
            },
            {
              "label": "秀洲",
              "value": "xiuzhou"
            }
          ]
        },
        {
          "label": "金华",
          "value": "jinhua",
          "children": [
            {
              "label": "婺城",
              "value": "wucheng"
            },
            {
              "label": "金东",
              "value": "jindong"
            }
          ]
        },
        {
          "label": "常州",
          "value": "changzhou",
          "children": [
            {
              "label": "天宁",
              "value": "tianning"
            },
            {
              "label": "钟楼",
              "value": "zhonglou"
            },
            {
              "label": "武进",
              "value": "wujin"
            }
          ]
        },
        {
          "label": "南通",
          "value": "nantong",
          "children": [
            {
              "label": "崇川",
              "value": "chongchuan"
            },
            {
              "label": "通州",
              "value": "tongzhou"
            }
          ]
        }
      ]
    },
    {
      "label": "华南",
      "value": "south",
      "children": [
        {
          "label": "深圳",
          "value": "shenzhen",
          "children": [
            {
              "label": "南山区",
              "value": "nanshan"
            },
            {
              "label": "福田区",
              "value": "futian"
            },
            {
              "label": "罗湖区",
              "value": "luohu"
            },
            {
              "label": "宝安区",
              "value": "baoan"
            },
            {
              "label": "龙岗区",
              "value": "longgang"
            },
            {
              "label": "龙华区",
              "value": "longhua"
            }
          ]
        },
        {
          "label": "广州",
          "value": "guangzhou",
          "children": [
            {
              "label": "天河",
              "value": "tianhe"
            },
            {
              "label": "越秀",
              "value": "yuexiu"
            },
            {
              "label": "海珠",
              "value": "haizhu"
            },
            {
              "label": "番禺",
              "value": "panyu"
            },
            {
              "label": "黄埔",
              "value": "huangpu_gz"
            },
            {
              "label": "白云",
              "value": "baiyun"
            }
          ]
        },
        {
          "label": "东莞",
          "value": "dongguan",
          "children": [
            {
              "label": "南城",
              "value": "nancheng"
            },
            {
              "label": "东城",
              "value": "dongcheng"
            },
            {
              "label": "虎门",
              "value": "humen"
            }
          ]
        },
        {
          "label": "厦门",
          "value": "xiamen",
          "children": [
            {
              "label": "思明",
              "value": "siming"
            },
            {
              "label": "湖里",
              "value": "huli"
            },
            {
              "label": "集美",
              "value": "jimei"
            }
          ]
        },
        {
          "label": "佛山",
          "value": "foshan",
          "children": [
            {
              "label": "禅城",
              "value": "chancheng"
            },
            {
              "label": "南海",
              "value": "nanhai"
            },
            {
              "label": "顺德",
              "value": "shunde"
            }
          ]
        },
        {
          "label": "珠海",
          "value": "zhuhai",
          "children": [
            {
              "label": "香洲",
              "value": "xiangzhou"
            },
            {
              "label": "金湾",
              "value": "jinwan"
            }
          ]
        },
        {
          "label": "惠州",
          "value": "huizhou",
          "children": [
            {
              "label": "惠城",
              "value": "huicheng"
            },
            {
              "label": "惠阳",
              "value": "huiyang"
            }
          ]
        },
        {
          "label": "中山",
          "value": "zhongshan",
          "children": [
            {
              "label": "石岐",
              "value": "shiqi"
            },
            {
              "label": "东区",
              "value": "dongqu"
            }
          ]
        },
        {
          "label": "南宁",
          "value": "nanning",
          "children": [
            {
              "label": "青秀",
              "value": "qingxiu"
            },
            {
              "label": "兴宁",
              "value": "xingning"
            }
          ]
        },
        {
          "label": "海口",
          "value": "haikou",
          "children": [
            {
              "label": "美兰",
              "value": "meilan"
            },
            {
              "label": "龙华",
              "value": "longhua_hk"
            }
          ]
        }
      ]
    },
    {
      "label": "华北",
      "value": "north",
      "children": [
        {
          "label": "北京",
          "value": "beijing",
          "children": [
            {
              "label": "朝阳",
              "value": "chaoyang"
            },
            {
              "label": "海淀",
              "value": "haidian"
            },
            {
              "label": "东城",
              "value": "dongcheng_bj"
            },
            {
              "label": "西城",
              "value": "xicheng"
            },
            {
              "label": "丰台",
              "value": "fengtai"
            },
            {
              "label": "通州",
              "value": "tongzhou_bj"
            }
          ]
        },
        {
          "label": "天津",
          "value": "tianjin",
          "children": [
            {
              "label": "和平",
              "value": "heping"
            },
            {
              "label": "河西",
              "value": "hexi"
            },
            {
              "label": "南开",
              "value": "nankai"
            }
          ]
        },
        {
          "label": "石家庄",
          "value": "shijiazhuang",
          "children": [
            {
              "label": "长安",
              "value": "changan"
            },
            {
              "label": "桥西",
              "value": "qiaoxi"
            }
          ]
        },
        {
          "label": "太原",
          "value": "taiyuan",
          "children": [
            {
              "label": "小店",
              "value": "xiaodian"
            },
            {
              "label": "迎泽",
              "value": "yingze"
            }
          ]
        },
        {
          "label": "呼和浩特",
          "value": "hohhot",
          "children": [
            {
              "label": "新城区",
              "value": "xincheng"
            },
            {
              "label": "回民区",
              "value": "huimin"
            }
          ]
        },
        {
          "label": "唐山",
          "value": "tangshan",
          "children": [
            {
              "label": "路北",
              "value": "lubei"
            },
            {
              "label": "路南",
              "value": "lunan"
            }
          ]
        },
        {
          "label": "保定",
          "value": "baoding",
          "children": [
            {
              "label": "竞秀",
              "value": "jingxiu"
            },
            {
              "label": "莲池",
              "value": "lianchi"
            }
          ]
        },
        {
          "label": "大同",
          "value": "datong",
          "children": [
            {
              "label": "平城",
              "value": "pingcheng"
            },
            {
              "label": "云冈",
              "value": "yungang"
            }
          ]
        }
      ]
    },
    {
      "label": "西南",
      "value": "southwest",
      "children": [
        {
          "label": "成都",
          "value": "chengdu",
          "children": [
            {
              "label": "武侯",
              "value": "wuhou"
            },
            {
              "label": "高新区",
              "value": "gaoxin"
            },
            {
              "label": "锦江",
              "value": "jinjiang"
            },
            {
              "label": "青羊",
              "value": "qingyang"
            },
            {
              "label": "成华",
              "value": "chenghua"
            },
            {
              "label": "双流",
              "value": "shuangliu"
            }
          ]
        },
        {
          "label": "重庆",
          "value": "chongqing",
          "children": [
            {
              "label": "渝中",
              "value": "yuzhong"
            },
            {
              "label": "江北",
              "value": "jiangbei_cq"
            },
            {
              "label": "渝北",
              "value": "yubei"
            }
          ]
        },
        {
          "label": "昆明",
          "value": "kunming",
          "children": [
            {
              "label": "五华",
              "value": "wuhua"
            },
            {
              "label": "盘龙",
              "value": "panlong"
            }
          ]
        },
        {
          "label": "贵阳",
          "value": "guiyang",
          "children": [
            {
              "label": "南明",
              "value": "nanming"
            },
            {
              "label": "云岩",
              "value": "yunyan"
            }
          ]
        },
        {
          "label": "拉萨",
          "value": "lhasa",
          "children": [
            {
              "label": "城关",
              "value": "chengguan"
            }
          ]
        },
        {
          "label": "绵阳",
          "value": "mianyang",
          "children": [
            {
              "label": "涪城",
              "value": "fucheng"
            },
            {
              "label": "游仙",
              "value": "youxian"
            }
          ]
        },
        {
          "label": "大理",
          "value": "dali",
          "children": [
            {
              "label": "大理市",
              "value": "dali_city"
            }
          ]
        },
        {
          "label": "丽江",
          "value": "lijiang",
          "children": [
            {
              "label": "古城区",
              "value": "gucheng"
            }
          ]
        }
      ]
    },
    {
      "label": "华中",
      "value": "central",
      "children": [
        {
          "label": "武汉",
          "value": "wuhan",
          "children": [
            {
              "label": "武昌",
              "value": "wuchang"
            },
            {
              "label": "洪山",
              "value": "hongshan"
            },
            {
              "label": "江汉",
              "value": "jianghan"
            }
          ]
        },
        {
          "label": "长沙",
          "value": "changsha",
          "children": [
            {
              "label": "岳麓",
              "value": "yuelu"
            },
            {
              "label": "芙蓉",
              "value": "furong"
            },
            {
              "label": "天心",
              "value": "tianxin"
            }
          ]
        },
        {
          "label": "郑州",
          "value": "zhengzhou",
          "children": [
            {
              "label": "金水",
              "value": "jinshui"
            },
            {
              "label": "中原",
              "value": "zhongyuan"
            }
          ]
        },
        {
          "label": "南昌",
          "value": "nanchang",
          "children": [
            {
              "label": "东湖",
              "value": "donghu"
            },
            {
              "label": "西湖",
              "value": "xihu_nc"
            }
          ]
        },
        {
          "label": "洛阳",
          "value": "luoyang",
          "children": [
            {
              "label": "洛龙",
              "value": "luolong"
            },
            {
              "label": "涧西",
              "value": "jianxi"
            }
          ]
        },
        {
          "label": "襄阳",
          "value": "xiangyang",
          "children": [
            {
              "label": "襄城",
              "value": "xiangcheng_xy"
            }
          ]
        },
        {
          "label": "株洲",
          "value": "zhuzhou",
          "children": [
            {
              "label": "天元",
              "value": "tianyuan"
            }
          ]
        },
        {
          "label": "宜昌",
          "value": "yichang",
          "children": [
            {
              "label": "西陵",
              "value": "xiling"
            }
          ]
        }
      ]
    },
    {
      "label": "东北",
      "value": "northeast",
      "children": [
        {
          "label": "沈阳",
          "value": "shenyang",
          "children": [
            {
              "label": "和平",
              "value": "heping_sy"
            },
            {
              "label": "沈河",
              "value": "shenhe"
            },
            {
              "label": "浑南",
              "value": "hunnan"
            }
          ]
        },
        {
          "label": "大连",
          "value": "dalian",
          "children": [
            {
              "label": "中山",
              "value": "zhongshan_dl"
            },
            {
              "label": "沙河口",
              "value": "shahekou"
            }
          ]
        },
        {
          "label": "长春",
          "value": "changchun",
          "children": [
            {
              "label": "朝阳",
              "value": "chaoyang_cc"
            },
            {
              "label": "南关",
              "value": "nanguan"
            }
          ]
        },
        {
          "label": "哈尔滨",
          "value": "harbin",
          "children": [
            {
              "label": "南岗",
              "value": "nangang"
            },
            {
              "label": "道里",
              "value": "daoli"
            }
          ]
        },
        {
          "label": "鞍山",
          "value": "anshan",
          "children": [
            {
              "label": "铁东",
              "value": "tiedong"
            }
          ]
        },
        {
          "label": "吉林",
          "value": "jilin",
          "children": [
            {
              "label": "船营",
              "value": "chuanying"
            }
          ]
        },
        {
          "label": "齐齐哈尔",
          "value": "qiqihar",
          "children": [
            {
              "label": "龙沙",
              "value": "longsha"
            }
          ]
        },
        {
          "label": "大庆",
          "value": "daqing",
          "children": [
            {
              "label": "萨尔图",
              "value": "saertu"
            }
          ]
        }
      ]
    },
    {
      "label": "西北",
      "value": "northwest",
      "children": [
        {
          "label": "西安",
          "value": "xian",
          "children": [
            {
              "label": "雁塔",
              "value": "yanta"
            },
            {
              "label": "碑林",
              "value": "beilin"
            },
            {
              "label": "未央",
              "value": "weiyang"
            }
          ]
        },
        {
          "label": "兰州",
          "value": "lanzhou",
          "children": [
            {
              "label": "城关",
              "value": "chengguan_lz"
            },
            {
              "label": "七里河",
              "value": "qilihe"
            }
          ]
        },
        {
          "label": "西宁",
          "value": "xining",
          "children": [
            {
              "label": "城中",
              "value": "chengzhong"
            }
          ]
        },
        {
          "label": "银川",
          "value": "yinchuan",
          "children": [
            {
              "label": "兴庆",
              "value": "xingqing"
            }
          ]
        },
        {
          "label": "乌鲁木齐",
          "value": "urumqi",
          "children": [
            {
              "label": "天山区",
              "value": "tianshan"
            }
          ]
        },
        {
          "label": "宝鸡",
          "value": "baoji",
          "children": [
            {
              "label": "渭滨",
              "value": "weibin"
            }
          ]
        },
        {
          "label": "咸阳",
          "value": "xianyang",
          "children": [
            {
              "label": "秦都",
              "value": "qindu"
            }
          ]
        },
        {
          "label": "天水",
          "value": "tianshui",
          "children": [
            {
              "label": "秦州",
              "value": "qinzhou"
            }
          ]
        }
      ]
    },
    {
      "label": "港澳台",
      "value": "gat",
      "children": [
        {
          "label": "香港",
          "value": "hongkong",
          "children": [
            {
              "label": "中西区",
              "value": "central_west"
            },
            {
              "label": "湾仔",
              "value": "wan_chai"
            },
            {
              "label": "九龙城",
              "value": "kowloon_city"
            }
          ]
        },
        {
          "label": "澳门",
          "value": "macao",
          "children": [
            {
              "label": "澳门半岛",
              "value": "macao_peninsula"
            },
            {
              "label": "氹仔",
              "value": "taipa"
            }
          ]
        },
        {
          "label": "台北",
          "value": "taipei",
          "children": [
            {
              "label": "大安",
              "value": "daan"
            },
            {
              "label": "信义",
              "value": "xinyi"
            }
          ]
        },
        {
          "label": "高雄",
          "value": "kaohsiung",
          "children": [
            {
              "label": "前镇",
              "value": "qianzhen"
            }
          ]
        },
        {
          "label": "台中",
          "value": "taichung",
          "children": [
            {
              "label": "西屯",
              "value": "xitun"
            }
          ]
        },
        {
          "label": "新北",
          "value": "newtaipei",
          "children": [
            {
              "label": "板桥",
              "value": "banqiao"
            }
          ]
        },
        {
          "label": "台南",
          "value": "tainan",
          "children": [
            {
              "label": "东区",
              "value": "east_tn"
            }
          ]
        },
        {
          "label": "桃园",
          "value": "taoyuan",
          "children": [
            {
              "label": "桃园区",
              "value": "taoyuan_dist"
            }
          ]
        }
      ]
    }
  ];

  (function initKitCascader() {
    var host = document.getElementById("kit-cascader");
    if (!host || !window.WA_CASCADER || typeof WA_CASCADER.setOptions !== "function") return;
    WA_CASCADER.setOptions(host, kitCascaderOptions);
  })();

  /* —— 提及 / 自动完成：脚本注入选项，避免属性编码丢数据 —— */
  (function initKitSuggest() {
    var mentionHost = document.querySelector("[data-wa-mention]");
    if (mentionHost && window.WA_MENTION && typeof WA_MENTION.setOptions === "function") {
      WA_MENTION.setOptions(mentionHost, ["小林", "阿哲", "米米", "老周", "Cindy", "阿杰"]);
    }
    var acHost = document.querySelector("[data-wa-autocomplete]");
    if (acHost && window.WA_AUTOCOMPLETE && typeof WA_AUTOCOMPLETE.setOptions === "function") {
      WA_AUTOCOMPLETE.setOptions(acHost, [
        "春季会员日方案",
        "新品上市传播",
        "达人种草合作",
        "社群裂变活动",
        "周年庆直播专场",
        "沉睡用户召回",
      ]);
    }
  })();

  /* —— 搜索图标：空值轻提示，有值示意搜索 —— */
  document.querySelectorAll("[data-kit-search-trigger]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var sel = btn.getAttribute("data-kit-search-input") || "";
      var input = sel ? document.querySelector(sel) : null;
      if (!input) input = btn.closest(".wa-field") && btn.closest(".wa-field").querySelector(".wa-field__input");
      var q = input ? String(input.value || "").trim() : "";
      if (!q) {
        flashFeedback("info", "请输入关键词");
        if (input) input.focus();
        return;
      }
      flashFeedback("success", "已搜索：" + q);
    });
  });

  /* —— 组件预览：轻提示 / 吐司 / 右侧通知 —— */
  var toastCopy = {
    info: "这是一条信息提示",
    success: "操作成功",
    warning: "请注意检查输入",
    error: "操作失败，请重试",
  };
  var notifyCopy = {
    info: { title: "系统提示", text: "有一条新的产品动态可查看。" },
    success: { title: "保存成功", text: "你的修改已同步到云端。" },
    warning: { title: "容量将满", text: "建议清理不用的草稿后再继续。" },
    error: { title: "同步失败", text: "网络异常，请稍后重试。" },
  };

  document.querySelectorAll("[data-kit-toast]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var type = btn.getAttribute("data-kit-toast") || "info";
      var msg = toastCopy[type] || toastCopy.info;
      if (window.WA_TOAST && typeof window.WA_TOAST[type] === "function") {
        window.WA_TOAST[type](msg);
      } else if (window.WA_TOAST) {
        window.WA_TOAST.show(msg, { type: type });
      }
    });
  });

  document.querySelectorAll("[data-kit-notify]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var type = btn.getAttribute("data-kit-notify") || "info";
      var pack = notifyCopy[type] || notifyCopy.info;
      if (window.WA_NOTIFY && typeof window.WA_NOTIFY[type] === "function") {
        window.WA_NOTIFY[type](pack.text, { title: pack.title });
      } else if (window.WA_NOTIFY) {
        window.WA_NOTIFY.show(pack.text, { type: type, title: pack.title });
      }
    });
  });

  /* —— 组件预览：下拉菜单项 —— */
  var dropdownCopy = {
    edit: "已选择：编辑",
    view: "已选择：查看",
    copy: "链接已复制",
    delete: "已选择：删除",
    pdf: "开始导出 PDF",
    png: "开始导出图片",
  };
  document.querySelectorAll("[data-kit-dropdown-action]").forEach(function (item) {
    item.addEventListener("click", function () {
      var key = item.getAttribute("data-kit-dropdown-action") || "";
      var msg = dropdownCopy[key] || "已选择操作";
      flashFeedback("info", msg);
    });
  });

  /* —— 组件预览：秒杀倒计时 —— */
  (function initKitCountdown() {
    var el = document.querySelector("[data-kit-countdown]");
    if (!el) return;
    var parts = String(el.textContent || "0:0:0").split(":").map(function (n) {
      return parseInt(n, 10) || 0;
    });
    var left = parts[0] * 3600 + parts[1] * 60 + parts[2];
    function pad(n) {
      return n < 10 ? "0" + n : String(n);
    }
    function tick() {
      if (left < 0) left = 0;
      var h = Math.floor(left / 3600);
      var m = Math.floor((left % 3600) / 60);
      var s = left % 60;
      el.textContent = pad(h) + ":" + pad(m) + ":" + pad(s);
      if (left > 0) left -= 1;
    }
    tick();
    setInterval(tick, 1000);
  })();

  /* —— 组件预览：确认框 —— */
  document.querySelectorAll("[data-kit-confirm]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (!window.WA_CONFIRM || typeof window.WA_CONFIRM.open !== "function") return;
      window.WA_CONFIRM.open({
        title: "确认删除？",
        message: "删除后不可恢复，是否继续？",
        confirmText: "删除",
        cancelText: "取消",
        danger: true,
      }).then(function (ok) {
        if (ok) flashFeedback("success", "已确认删除");
        else flashFeedback("info", "已取消");
      });
    });
  });

  /* —— 组件预览：表格底栏批量 / 分页 —— */
  var batchCopy = {
    delete: "批量删除（演示）：请先勾选行",
    status: "设置状态（演示）：请先勾选行",
  };
  document.querySelectorAll("[data-kit-batch]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var key = btn.getAttribute("data-kit-batch") || "";
      flashFeedback("info", batchCopy[key] || "批量操作（演示）");
    });
  });

  document.querySelectorAll("[data-kit-pagination] [data-kit-page]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (btn.disabled) return;
      var key = btn.getAttribute("data-kit-page") || "";
      if (key === "prev") {
        flashFeedback("info", "已到第一页（演示）");
        return;
      }
      if (key === "next") {
        flashFeedback("info", "切换到第 2 页（演示）");
        return;
      }
      flashFeedback("info", "切换到第 " + key + " 页（演示）");
    });
  });
})();
