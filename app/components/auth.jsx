"use client";
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import {} from "../components/index.js";
import {} from "../lib/index.js";
export function Auth({ isShowed, onClose }) {
  // 输入区域配置
  const config = {
    userName: "userName",
    password: "password",
    ensurePasword: ".ensurePasword",
    email: "email",
  };

  // 登录/注册切换
  const [isLogin, setIsLogin] = useState(true);

  // 表单数据
  const [form, setForm] = useState({});

  // 是否接触
  const [touch, setTouch] = useState({});

  // 切换表单
  const handleToggleLogPerform = () => {
    setIsLogin(!isLogin);
  };

  // 收集数据
  const handleSetFormInformation = (e) => {
    // 解构获得点击组件的数据
    const { name, value } = e.target;

    // 填充进set
    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
    setTouch((prev) => ({
      ...prev,
      [name]: true,
    }));
  };
  useEffect(() => {
    // 正则验证
  }, [form, touch]);
  return (
    isShowed && (
      <div className="w-full h-full flex-center">
        {/* 切换容器 */}
        <div
          className={`relative w-[80%] sm:w-1/2 lg:w-1/3 min-h-[38%] bg-[#141414] shadow-[0_0_0_1px_#343434] rounded-xl text-[#F5F7FF] transition-short
            `}
        >
          {/* 关闭页面 */}
          <div
            onClick={onClose}
            className="group absolute top-2 right-2 px-4 py-1 rounded-sm cursor-pointer 
                    transition-short hover:bg-[#ec2828] hover:scale-110"
          >
            <X className="group-hover:text-[#F5F7FF] scale-90"></X>
          </div>
          {isLogin ? (
            <div className="flex flex-col gap-2">
              {/* 登录区域 */}
              <p className="text-xl  pl-[40%] pt-[5%]">{"AI Agent"}</p>
              <div className="w-full relative flex flex-col gap-6 px-12 pt-8">
                {/* 登录组 */}
                <div className="relative flex flex-col gap-6">
                  {/* 登录用户名 */}
                  <div className="flex gap-4">
                    <label className="primary-label" for={`${config.userName}`}>
                      用户名
                    </label>
                    <input
                      className="primary-input"
                      name={`${config.userName}`}
                    />
                  </div>
                  {/* 登录密码 */}
                  <div className="flex gap-4">
                    <label
                      className="primary-label "
                      for={`${config.password}`}
                    >
                      密码
                    </label>
                    <input
                      className="primary-input"
                      name={`${config.password}`}
                    />
                  </div>
                </div>
                {/* 提交按钮 */}
                <div className="w-full relative">
                  <button
                    className="absolute top-2 right-[45%] w-fit px-6 py-1 bg-[#0d52ff] rounded-sm cursor-pointer
                 transition-short hover:bg-[#0b3ec0] hover:text-white hover:scale-120 active:scale-90"
                  >
                    Login
                  </button>
                  {/* 忘记密码 */}
                  <div className="absolute top-4 text-sm text-[#646464] cursor-pointer transition-short hover:text-white active:scale-90">
                    忘记密码?
                  </div>
                  {/*注册按钮 */}
                  <div
                    onClick={() => handleToggleLogPerform()}
                    className="absolute top-4 right-[20%] text-sm text-[#646464] cursor-pointer transition-short hover:text-white active:scale-90"
                  >
                    注册
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="w-full flex flex-col gap-8 px-12 py-6">
              {/* 注册区域 */}
              <div className="flex-center gap-2 text-xl text-[#F5F7FF]">
                {/* 注册描述文字 */}
                <span className="text-[#ff3d20]">*</span>
                <span>注册账户</span>
                <span className="text-[#ff3d20]">*</span>
              </div>
              {/* 注册信息输入区域 */}
              <div className="w-full flex flex-col gap-8 ">
                {/* 注册用户名 */}
                <div className="flex gap-4">
                  <label className="primary-label" for={`${config.userName}`}>
                    用户名
                  </label>
                  <input
                    className="primary-input"
                    name={`${config.userName}`}
                  />
                </div>
                {/* 注册密码 */}
                <div className="flex gap-4">
                  <label className="primary-label" for={`${config.password}`}>
                    密码
                  </label>
                  <input
                    className="primary-input"
                    name={`${config.password}`}
                  />
                </div>
                {/* 注册确认密码 */}
                <div className="flex gap-4">
                  <label
                    className="primary-label"
                    for={`${config.ensurePasword}`}
                  >
                    确认密码
                  </label>
                  <input
                    className="primary-input"
                    name={`${config.ensurePasword}`}
                  />
                </div>
                {/* 注册邮箱*/}
                <div className="flex gap-4">
                  <label className="primary-label" for={`${config.email}`}>
                    邮箱
                  </label>
                  <input className="primary-input" name={`${config.email}`} />
                </div>
              </div>
              {/* 切换登录界面 */}
              <div className="relative w-full flex-center">
                <p
                  onClick={() => handleToggleLogPerform()}
                  className="absolute -left-4 text-sm text-[#646464] cursor-pointer transition-short hover:text-white active:scale-90"
                >
                  已有帐户,立即登录
                </p>
                {/* 注册提交按钮 */}
                <button
                  className="w-fit px-6 py-1 bg-[#0d52ff] rounded-sm cursor-pointer
                 transition-short hover:bg-[#0b3ec0] hover:text-white hover:scale-120 active:scale-90"
                >
                  Logup
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    )
  );
}
